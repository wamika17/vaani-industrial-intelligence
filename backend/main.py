from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Literal
import asyncio, json, math, random, sqlite3, time, os
from datetime import datetime, timezone
from backend.localization import assistant_message

app = FastAPI(title="VAANI", description="Simulated machine health for small manufacturers")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
DB = os.environ.get("DATABASE_PATH", "vaani.db")
ASSETS = {
 "MOTOR_014": dict(name="Motor 014", category="Electric motor", temperature=64., vibration=2.1, current=12.4, voltage=228., health=94),
 "CONVEYOR_002": dict(name="Conveyor 002", category="Belt conveyor", temperature=51., vibration=1.4, current=9.2, voltage=231., health=91),
 "PUMP_006": dict(name="Pump 006", category="Water pump", temperature=57., vibration=1.8, current=10.6, voltage=226., health=88),
 "COMPRESSOR_003": dict(name="Compressor 003", category="Air compressor", temperature=68., vibration=2.6, current=15.1, voltage=234., health=85),
}
history={k:[] for k in ASSETS}; alerts=[]; demo={"active":False,"step":0}; clients=set(); pending={}
class TicketRequest(BaseModel):
    asset_id: str
    issue: str = Field(min_length=3, max_length=400)
    priority: Literal["LOW","MEDIUM","HIGH","CRITICAL"] = "MEDIUM"
    action: str = Field(default="Inspect and report findings",max_length=400)
class Command(BaseModel):
    text: str = Field(min_length=1,max_length=1000)
    language: str = "English"
    context_asset: str|None = None
class Confirmation(BaseModel): token: str

def connect():
    db=sqlite3.connect(DB); db.row_factory=sqlite3.Row
    db.execute("CREATE TABLE IF NOT EXISTS tickets(id INTEGER PRIMARY KEY,asset_id TEXT,issue TEXT,priority TEXT,status TEXT,assigned_to TEXT,action TEXT,created_at TEXT)")
    db.execute("CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,event TEXT,asset_id TEXT,detail TEXT,created_at TEXT)"); db.commit(); return db
def log(event,asset,detail):
    with connect() as db: db.execute("INSERT INTO audit(event,asset_id,detail,created_at) VALUES(?,?,?,?)",(event,asset,detail,datetime.now(timezone.utc).isoformat()))
def classify_status(temperature:float,vibration:float,current:float)->str:
    if temperature>94 or vibration>7: return "CRITICAL"
    if temperature>83 or vibration>5.5: return "WARNING"
    if (temperature>70 and vibration>3 and current>13) or temperature>75 or vibration>3.6: return "ADVISORY"
    return "NORMAL"
def state(asset_id):
    a=ASSETS[asset_id]; temp=a["temperature"]; vib=a["vibration"]
    s=classify_status(temp,vib,a["current"])
    return {"id":asset_id,**a,"status":s,"history":history[asset_id][-30:],"detail":"Temperature and vibration are rising together, alongside a change in current draw." if s!="NORMAL" else "No unusual changes detected.","recommendation":"Arrange a safe inspection of the motor mount, cooling airflow and drive current." if s!="NORMAL" else "Continue routine checks during your normal shift."}
def tick():
    motor=ASSETS["MOTOR_014"]
    previous=classify_status(motor["temperature"],motor["vibration"],motor["current"])
    for asset_id,a in ASSETS.items():
        if asset_id=="MOTOR_014" and demo["active"]:
            p=demo["step"]
            a["temperature"]=64+min(p*1.55,34)
            a["vibration"]=2.1+min(p*.19,5.5)
            a["current"]=12.4+math.sin(p/2)*1.2+p*.14+random.uniform(-.2,.2)
            a["health"]=max(23,94-p*3)
        else:
            a["temperature"]+=random.uniform(-.15,.15)
            a["vibration"]+=random.uniform(-.025,.025)
        history[asset_id].append({"time":datetime.now().strftime("%H:%M:%S"),"temperature":round(a["temperature"],1),"vibration":round(a["vibration"],2),"current":round(a["current"],1),"voltage":a["voltage"]})
        history[asset_id]=history[asset_id][-40:]
    if demo["active"]:
        demo["step"]+=1
        a=state("MOTOR_014")
        current_status=a["status"]
        if current_status!="NORMAL" and current_status!=previous:
            alerts.insert(0,{"id":time.time_ns(),"asset_id":"MOTOR_014","severity":current_status,"time":datetime.now(timezone.utc).isoformat(),"title":"Motor 014 is changing gradually" if current_status=="ADVISORY" else "Motor 014 needs a closer inspection","explanation":a["detail"],"action":a["recommendation"],"acknowledged":False,"measurements":{"Temperature Celsius":a["temperature"],"Vibration mm per s":a["vibration"],"Current A":round(a["current"],1)}})
            del alerts[50:]
async def simulator():
    while True:
        tick()
        for ws in list(clients):
            try: await ws.send_json({"type":"telemetry","assets":[state(k) for k in ASSETS]})
            except: clients.discard(ws)
        await asyncio.sleep(2)
@app.on_event("startup")
async def startup():
    if os.path.dirname(DB): os.makedirs(os.path.dirname(DB),exist_ok=True)
    connect(); asyncio.create_task(simulator())
@app.get("/api/health")
def health(): return {"status":"ok","mode":"simulated","transport":"websocket","assets":len(ASSETS),"demo":demo["active"]}
@app.get("/api/assets")
def assets(): return [state(k) for k in ASSETS]
@app.get("/api/alerts")
def get_alerts(): return alerts[:50]
@app.post("/api/alerts/{alert_id}/acknowledge")
def acknowledge(alert_id:int):
    item=next((x for x in alerts if x["id"]==alert_id),None)
    if item is None: raise HTTPException(404,"Alert not found")
    item["acknowledged"]=True; log("Alert acknowledged",item["asset_id"],item["title"])
    return {"ok":True,"alert":item}
@app.get("/api/contacts")
def get_contacts():
    return [{"name":"Anil Mehta","role":"Maintenance technician","phone":"+91 90000 10021"},{"name":"Suresh Kumar","role":"Workshop supervisor","phone":"+91 90000 10022"}]
@app.get("/api/tickets")
def tickets():
    with connect() as db: return [dict(r) for r in db.execute("SELECT * FROM tickets ORDER BY id DESC")]
@app.get("/api/audit")
def audit():
    with connect() as db: return [dict(r) for r in db.execute("SELECT * FROM audit ORDER BY id DESC LIMIT 50")]
@app.post("/api/demo/start")
def start_demo():
    demo.update(active=True,step=0); alerts[:]=[item for item in alerts if item["asset_id"]!="MOTOR_014"]
    ASSETS["MOTOR_014"].update(temperature=64.,vibration=2.1,current=12.4,health=94)
    return {"ok":True,"message":"Motor 014 demo started"}
@app.post("/api/demo/reset")
def reset_demo():
    demo.update(active=False,step=0); ASSETS["MOTOR_014"].update(temperature=64.,vibration=2.1,current=12.4,health=94); alerts[:]=[item for item in alerts if item["asset_id"]!="MOTOR_014"]; return {"ok":True,"message":"Demo reset"}
@app.post("/api/tickets")
def create_ticket(req:TicketRequest):
    if req.asset_id not in ASSETS: raise HTTPException(422,"Unknown machine ID")
    with connect() as db:
        cur=db.execute("INSERT INTO tickets(asset_id,issue,priority,status,assigned_to,action,created_at) VALUES(?,?,?,'OPEN','Anil Mehta',?,?)",(req.asset_id,req.issue,req.priority,req.action,datetime.now(timezone.utc).isoformat())); tid=cur.lastrowid
    log("Maintenance request created",req.asset_id,req.issue); return {"id":tid,"asset_id":req.asset_id,"issue":req.issue,"priority":req.priority,"status":"OPEN","assigned_to":"Anil Mehta","action":req.action,"notification":"Simulated notification recorded"}
@app.post("/api/assistant/interpret")
def interpret(cmd:Command):
    import re
    language=cmd.language if cmd.language in ("English","Hindi","Kannada") else "English"
    text=cmd.text.lower(); found=re.findall(r"(motor|conveyor|pump|compressor)[ _-]*0?(14|02|06|03)",text,re.I)
    aid=cmd.context_asset if cmd.context_asset in ASSETS else None
    if found:
        name,num=found[0]; aid={"motor":"MOTOR_014","conveyor":"CONVEYOR_002","pump":"PUMP_006","compressor":"COMPRESSOR_003"}[name.lower()]
    elif not aid and any(x in text for x in ["it","its","machine","attention","inspect"]): aid=next((k for k in ASSETS if state(k)["status"]!="NORMAL"),None)
    alert_terms=["alert","warning","\u091a\u0947\u0924\u093e\u0935\u0928\u0940","\u0c8e\u0c9a\u0ccd\u0c9a\u0cb0\u0cbf\u0c95\u0cc6"]
    if not aid and any(term in text for term in alert_terms) and alerts: aid=alerts[0]["asset_id"]
    if not aid:
        help_terms=["help","\u0938\u0939\u093e\u092f\u0924\u093e","\u092e\u0926\u0926","\u0cb8\u0cb9\u0cbe\u0caf"]
        is_help=any(term in text for term in help_terms)
        is_alert=any(term in text for term in alert_terms)
        key="help" if is_help else "no_alerts" if is_alert and not alerts else "clarify"
        return {"response":assistant_message(language,key),"confirmation_required":False}
    a=state(aid)
    action_words=["inspect","maintenance","ticket","inform","notify","technician","check","\u091c\u093e\u0902\u091a","\u091c\u093e\u0901\u091a","\u0928\u093f\u0930\u0940\u0915\u094d\u0937\u0923","\u0930\u0916\u0930\u0916\u093e\u0935","\u0924\u0915\u0928\u0940\u0936\u093f\u092f\u0928","\u0caa\u0cb0\u0cbf\u0cb6\u0cc0\u0cb2","\u0ca4\u0caa\u0cbe\u0cb8\u0ca3\u0cc6","\u0ca8\u0cbf\u0cb0\u0ccd\u0cb5\u0cb9\u0ca3","\u0ca4\u0c82\u0ca4\u0ccd\u0cb0\u0c9c\u0ccd\u0c9e"]
    if any(x in text for x in action_words):
        token=f"demo-{aid}-{time.time_ns()}"
        values={"name":a["name"],"temperature":f"{a['temperature']:.1f}","vibration":f"{a['vibration']:.2f}"}
        pending[token]={"asset_id":aid,"issue":assistant_message(language,"ticket_issue",name=a["name"]),"priority":"CRITICAL" if a["status"]=="CRITICAL" else "HIGH" if a["status"]=="WARNING" else "MEDIUM","action":assistant_message(language,"inspection_action"),"language":language}
        return {"response":assistant_message(language,"inspection_confirm",**values),"confirmation_required":True,"asset_id":aid,"action":"ticket","target_role":"maintenance technician","confirmation_token":token}
    log("Machine health queried",aid,cmd.text)
    key="normal" if a["status"]=="NORMAL" else "attention"
    values={"name":a["name"],"temperature":f"{a['temperature']:.1f}","vibration":f"{a['vibration']:.2f}","current":f"{a['current']:.1f}"}
    return {"response":assistant_message(language,key,**values),"confirmation_required":False,"data":{"asset_id":aid}}
@app.post("/api/assistant/confirm")
def confirm(req:Confirmation):
    data=pending.pop(req.token,None)
    if not data: raise HTTPException(400,"Confirmation expired or already used")
    with connect() as db:
        cur=db.execute("INSERT INTO tickets(asset_id,issue,priority,status,assigned_to,action,created_at) VALUES(?,?,?,'OPEN','Anil Mehta',?,?)",(data["asset_id"],data["issue"],data["priority"],data["action"],datetime.now(timezone.utc).isoformat())); tid=cur.lastrowid
    log("Voice confirmed maintenance request",data["asset_id"],data["issue"])
    return {"id":tid,"response":assistant_message(data["language"],"ticket_success",asset_id=data["asset_id"])}
@app.websocket("/ws/telemetry")
async def telemetry(ws:WebSocket):
    await ws.accept(); clients.add(ws)
    try:
        while True: await ws.receive_text()
    except WebSocketDisconnect: clients.discard(ws)

if os.path.isdir("dist"):
    from fastapi.staticfiles import StaticFiles
    from fastapi.responses import FileResponse
    @app.get("/")
    def frontend(): return FileResponse("dist/index.html")
    app.mount("/assets",StaticFiles(directory="dist/assets"),name="assets")
