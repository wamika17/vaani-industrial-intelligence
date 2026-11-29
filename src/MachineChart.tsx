import {Area,AreaChart,CartesianGrid,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import type {Reading} from './types';
export default function MachineChart({data}:{data:Reading[]}){
  return <ResponsiveContainer width="100%" height={170}>
    <AreaChart data={data}>
      <defs><linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#4da88b" stopOpacity={.2}/><stop offset="100%" stopColor="#4da88b" stopOpacity={0}/></linearGradient></defs>
      <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#edf1ed"/>
      <XAxis dataKey="time" tick={{fontSize:10,fill:'#8a9690'}} axisLine={false} tickLine={false}/>
      <YAxis tick={{fontSize:10,fill:'#8a9690'}} axisLine={false} tickLine={false} width={33}/>
      <Tooltip/><Area dataKey="temperature" stroke="#4da88b" strokeWidth={2.5} fill="url(#tempFill)"/>
    </AreaChart>
  </ResponsiveContainer>;
}
