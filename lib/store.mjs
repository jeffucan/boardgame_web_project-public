const memory = new Map();
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;

async function database(query, method = 'GET', body) {
  const response = await fetch(new URL('/rest/v1/relay_rooms' + query, url), {
    method,
    headers: { apikey: key, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  if (method === 'POST' && response.status === 409) return [];
  if (!response.ok) throw new Error('Room store HTTP ' + response.status);
  return response.json();
}

export function roomStore(local) {
  if (url && key) return {
    async listPublic(){
      const query=new URLSearchParams({select:'code,game:state->>game,people:state->>seatsTaken','state->>visibility':'eq.public','state->>recruiting':'eq.true','state->>phase':'eq.lobby',order:'code.asc',limit:'500'});
      const rows=[];
      for(;;){
        query.set('offset',String(rows.length));
        const page=await database('?'+query);rows.push(...page);
        if(page.length<500)return rows;
      }
    },
    async remove(code, revision) {
      return Boolean((await database('?select=code&code=eq.'+code+'&revision=eq.'+revision, 'DELETE')).length);
    },
    async unchanged(code, revision, key) {
      const query = new URLSearchParams({
        select: 'revision', code: 'eq.' + code, revision: 'eq.' + revision,
        'state->players': 'cs.' + JSON.stringify([{ key }]),
      });
      return (await database('?' + query)).length > 0;
    },
    async read(code) { return (await database('?code=eq.' + code))[0]; },
    async create(row) { return Boolean((await database('?select=code', 'POST', row)).length); },
    async update(code, revision, state) {
      return Boolean((await database('?select=code&code=eq.' + code + '&revision=eq.' + revision,
        'PATCH', { revision: revision + 1, state })).length);
    },
  };
  if (!local || url || key) throw new Error('Room store is not configured');
  return {
    async listPublic(){
      return [...memory.values()].filter(({state:s})=>s.visibility==='public'&&s.phase==='lobby'&&s.recruiting)
        .map(({code,state:s})=>({code,game:s.game,people:s.seatsTaken}));
    },
    async remove(code, revision) {
      return memory.get(code)?.revision === revision && memory.delete(code);
    },
    async read(code) { return structuredClone(memory.get(code)); },
    async create(row) {
      if (memory.has(row.code)) return false;
      memory.set(row.code, structuredClone(row));
      return true;
    },
    async update(code, revision, state) {
      if (memory.get(code)?.revision !== revision) return false;
      memory.set(code, { code, revision: revision + 1, state: structuredClone(state) });
      return true;
    },
  };
}

