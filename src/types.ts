export type Status='NORMAL'|'ADVISORY'|'WARNING'|'CRITICAL';
export type Reading={time:string;temperature:number;vibration:number;current:number;voltage:number};
export type Asset={id:string;name:string;category:string;status:Status;temperature:number;vibration:number;current:number;voltage:number;health:number;history:Reading[];recommendation:string;detail:string};
export type Alert={id:number;asset_id:string;asset_name?:string;incident_id?:string;transition?:'new'|'escalation';previous_severity?:Status;severity:Status;time:string;title:string;explanation:string;action:string;acknowledged:boolean;measurements:Record<string,number>};
export type Ticket={id:number;asset_id:string;issue:string;priority:string;status:string;assigned_to:string;action:string;created_at:string};
