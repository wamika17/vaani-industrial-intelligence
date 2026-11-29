import type{Asset,Alert,Ticket}from'./types';
const headers={'Content-Type':'application/json'};
export async function get<T>(path:string):Promise<T>{const r=await fetch('/api'+path);if(!r.ok)throw new Error(`API ${r.status}`);return r.json()}
export async function post<T>(path:string,body:unknown):Promise<T>{const r=await fetch('/api'+path,{method:'POST',headers,body:JSON.stringify(body)});if(!r.ok)throw new Error((await r.json()).detail||`API ${r.status}`);return r.json()}
export const loadAssets=()=>get<Asset[]>('/assets');export const loadAlerts=()=>get<Alert[]>('/alerts');export const loadTickets=()=>get<Ticket[]>('/tickets');export const loadAudit=()=>get<any[]>('/audit');
export const loadHealth=()=>get<{status:string;mode:string;transport:string;demo:boolean}>('/health');
