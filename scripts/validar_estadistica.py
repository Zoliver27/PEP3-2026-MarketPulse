#!/usr/bin/env python3
"""Validación walk-forward reproducible de MarketPulse con datos públicos reales."""
from __future__ import annotations
import csv, hashlib, json, math, time, urllib.parse, urllib.request
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "docs/validacion/datos"
OUT = ROOT / "docs/validacion/resultados"
CLASSES = ("up", "down", "stable")
Z = 1.96

def get_json(url):
    req = urllib.request.Request(url, headers={"User-Agent":"MarketPulse-Academic-Validation/1.0","Accept":"application/json"})
    with urllib.request.urlopen(req, timeout=30) as res:
        return json.loads(res.read().decode("utf-8"))

def binance(symbol, interval="1h", total=1500):
    rows, end = [], None
    while len(rows) < total:
        limit = min(1000, total-len(rows))
        params = {"symbol":symbol,"interval":interval,"limit":limit}
        if end is not None: params["endTime"] = end
        batch = get_json("https://api.binance.com/api/v3/klines?"+urllib.parse.urlencode(params))
        if not batch: break
        rows = batch + rows
        end = int(batch[0][0])-1
        if len(batch) < limit: break
        time.sleep(.15)
    now = int(time.time()*1000)
    rows = {int(r[0]):r for r in rows if int(r[6]) < now}
    result=[]
    for ts,r in sorted(rows.items())[-total:]:
        result.append({"timestamp":ts,"open_time":datetime.fromtimestamp(ts/1000,timezone.utc).isoformat(),
                       "close_time":datetime.fromtimestamp(int(r[6])/1000,timezone.utc).isoformat(),
                       "close":float(r[4]),"volume":float(r[5])})
    return result

def frankfurter(base, quote, start, end):
    q=urllib.parse.urlencode({"base":base,"quotes":quote,"from":start,"to":end})
    data=get_json("https://api.frankfurter.dev/v2/rates?"+q)
    return [{"date":r["date"],"timestamp":int(datetime.fromisoformat(r["date"]).replace(tzinfo=timezone.utc).timestamp()*1000),
             "close":float(r["rate"])} for r in data if r.get("base")==base and r.get("quote")==quote]

def check(rows, expected_ms=None, label="serie"):
    if len(rows)<120: raise ValueError(f"{label}: {len(rows)} observaciones; se requieren al menos 120.")
    vals=[r["close"] for r in rows]; ts=[r["timestamp"] for r in rows]
    if any(not math.isfinite(x) or x<=0 for x in vals): raise ValueError(f"{label}: cierres inválidos.")
    if ts != sorted(set(ts)): raise ValueError(f"{label}: timestamps duplicados o desordenados.")
    if expected_ms and any(ts[i]-ts[i-1] != expected_ms for i in range(1,len(ts))):
        raise ValueError(f"{label}: hay huecos horarios; no se comprimen automáticamente.")

def returns(closes, h):
    return [closes[i+h]/closes[i]-1 for i in range(len(closes)-h)]

def classify(r, threshold):
    return "up" if r>threshold else "down" if r < -threshold else "stable"

def distribution(rs):
    mean=sum(rs)/len(rs)
    sd=math.sqrt(sum((x-mean)**2 for x in rs)/(len(rs)-1))
    threshold=max(.0005,.1*sd)
    counts=Counter(classify(x,threshold) for x in rs)
    n=len(rs)
    probs={c:(counts[c]+1)/(n+3) for c in CLASSES}
    return probs,threshold,counts

def brier(forecasts, actuals):
    return sum(sum((f[c]-(1 if a==c else 0))**2 for c in CLASSES) for f,a in zip(forecasts,actuals))/len(actuals)

def wilson(k,n):
    p=k/n; den=1+Z*Z/n
    center=(p+Z*Z/(2*n))/den
    margin=Z*math.sqrt((p*(1-p)+Z*Z/(4*n))/n)/den
    return [max(0,center-margin),min(1,center+margin)]

def evaluate(rows, symbol, interval, horizon, steps, expected_ms=None):
    check(rows,expected_ms,symbol)
    closes=[r["close"] for r in rows]
    preds=[]; warm=max(80,4*steps)
    for i in range(warm,len(closes)-steps,max(1,steps)):
        train=returns(closes[max(0,i-500):i],steps)
        if len(train)<30: continue
        probs,threshold,counts=distribution(train)
        actual_return=closes[i+steps]/closes[i]-1
        actual=classify(actual_return,threshold)
        majority=max(CLASSES,key=lambda c:counts[c])
        predicted=max(CLASSES,key=lambda c:probs[c])
        preds.append({"timestamp":rows[i]["timestamp"],"actual_return":actual_return,
          "threshold":threshold,"actual":actual,"predicted":predicted,"probabilities":probs,
          "majority_class":majority})
    if len(preds)<10: raise ValueError(f"{symbol} {horizon}: solo {len(preds)} predicciones; mínimo 10.")
    actuals=[p["actual"] for p in preds]
    model=[p["probabilities"] for p in preds]
    majority=[{c:(1.0 if c==p["majority_class"] else 0.0) for c in CLASSES} for p in preds]
    uniform=[{c:1/3 for c in CLASSES} for _ in preds]
    predicted=[p["predicted"] for p in preds]
    matrix={a:{p:0 for p in CLASSES} for a in CLASSES}
    for a,p in zip(actuals,predicted): matrix[a][p]+=1
    dist=Counter(actuals)
    pr={}
    for cls in CLASSES:
        tp=matrix[cls][cls]
        fp=sum(matrix[a][cls] for a in CLASSES if a != cls)
        fn=sum(matrix[cls][p] for p in CLASSES if p != cls)
        pr[cls]={"precision":tp/(tp+fp) if tp+fp else 0.0,
                 "recall":tp/(tp+fn) if tp+fn else 0.0}
    return {"symbol":symbol,"interval":interval,"horizon":horizon,"observations":len(rows),
      "test_samples":len(preds),"period_start_utc":datetime.fromtimestamp(rows[0]["timestamp"]/1000,timezone.utc).isoformat(),
      "period_end_utc":datetime.fromtimestamp(rows[-1]["timestamp"]/1000,timezone.utc).isoformat(),
      "accuracy":sum(a==p for a,p in zip(actuals,predicted))/len(actuals),
      "majority_accuracy":sum(a==max(CLASSES,key=lambda c:p["majority_class"]==c) for a,p in zip(actuals,preds))/len(actuals),
      "brier_model":brier(model,actuals),"brier_majority_one_hot":brier(majority,actuals),
      "brier_uniform":brier(uniform,actuals),
      "class_distribution":{c:{"count":dist[c],"proportion":dist[c]/len(actuals),"wilson_95":wilson(dist[c],len(actuals))} for c in CLASSES},
      "confusion_matrix_actual_rows_predicted_columns":matrix,"precision_recall":pr,"test_predictions":preds}

def save(name, rows, metadata):
    DATA.mkdir(parents=True,exist_ok=True)
    raw=json.dumps({"metadata":metadata,"rows":rows},ensure_ascii=False,indent=2).encode()
    path=DATA/(name+".json"); path.write_bytes(raw)
    return {"file":str(path.relative_to(ROOT)),"sha256":hashlib.sha256(raw).hexdigest()}

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    now=datetime.now(timezone.utc).isoformat()
    results=[]; snapshots=[]
    for symbol,horizon,steps in [("BTCUSDT","1h",1),("ETHUSDT","24h",24)]:
        rows=binance(symbol)
        snapshots.append(save(symbol+"_1h",rows,{"source":"Binance Spot API /api/v3/klines",
          "symbol":symbol,"interval":"1h","retrieved_at_utc":now,"closed_candles_only":True}))
        results.append(evaluate(rows,symbol,"1h",horizon,steps,3600000))
    end=datetime.now(timezone.utc).date().isoformat()
    fx=frankfurter("USD","BRL","2024-01-01",end)
    snapshots.append(save("USD_BRL_frankfurter",fx,{"source":"Frankfurter API v2 /rates","base":"USD",
      "quote":"BRL","retrieved_at_utc":now,"frequency":"reference publication days"}))
    results.append(evaluate(fx,"USD/BRL","reference-day","7 observaciones",7))
    report={"title":"MarketPulse — validación estadística reproducible","generated_at_utc":now,
      "method":"Walk-forward; ventana máxima 500 cierres; warmup=max(80,4*h); paso=h.",
      "snapshots":snapshots,"results":results,
      "caveats":["El test respeta el orden temporal y no usa datos futuros para entrenar.",
        "Los rendimientos de horizonte pueden solaparse y ser dependientes; Wilson es nominal.",
        "La clase predicha coincide con la clase modal del entrenamiento por la definición del estimador.",
        "No incluye comisiones, spread, slippage, liquidez, impuestos ni ejecución.",
        "Los resultados describen solo los snapshots descargados y no garantizan desempeño futuro."]}
    out=OUT/"informe_validacion.json"; out.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
    fields=["symbol","interval","horizon","observations","test_samples","period_start_utc","period_end_utc",
      "accuracy","majority_accuracy","brier_model","brier_majority_one_hot","brier_uniform"]
    with (OUT/"metricas_resumen.csv").open("w",newline="",encoding="utf-8-sig") as f:
        w=csv.DictWriter(f,fieldnames=fields); w.writeheader()
        for r in results: w.writerow({k:r.get(k) for k in fields})
    print("Informe:",out)
    for r in results: print(r["symbol"],r["horizon"],"n=",r["test_samples"],
      "accuracy=",round(r["accuracy"],4),"Brier=",round(r["brier_model"],4),
      "mayoría=",round(r["brier_majority_one_hot"],4),"uniforme=",round(r["brier_uniform"],4))

if __name__=="__main__":
    main()
