import json, pathlib, datetime
import yfinance as yf
symbols="005930.KS 000660.KS 373220.KS 006400.KS 005380.KS 000270.KS 035420.KS 035720.KS 068270.KS 105560.KS 005490.KS 012330.KS 247540.KQ 086520.KQ NVDA AAPL TSLA MSFT GOOGL GOOG AMZN META AMD AVGO TSM NFLX PLTR SPY QQQ VOO SCHD JEPQ JEPI VTI BRK-B USDKRW=X".split()
p=pathlib.Path(__file__).with_name("quotes.json")
try: old=json.loads(p.read_text())
except Exception: old={}
quotes=old.get("quotes",{})
fx=old.get("fx")
success=0
for symbol in symbols:
    try:
        h=yf.Ticker(symbol).history(period="5d",interval="1d",auto_adjust=False,timeout=15)
        c=h["Close"].dropna()
        if c.empty: continue
        q={"price":float(c.iloc[-1]),"date":c.index[-1].date().isoformat(),"currency":"KRW" if symbol.endswith((".KS",".KQ")) else "USD"}
        if len(c)>1 and c.iloc[-2]>0: q["change"]=float((c.iloc[-1]/c.iloc[-2]-1)*100)
        if symbol=="USDKRW=X": fx=q
        else: quotes[symbol]=q
        success+=1
    except Exception as e: print(symbol,str(e))
if not success: raise SystemExit("No quotes received; keeping prior snapshot")
p.write_text(json.dumps({"generated":datetime.datetime.now(datetime.timezone.utc).isoformat(),"quotes":quotes,"fx":fx},allow_nan=False))
