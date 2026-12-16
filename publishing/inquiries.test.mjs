import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {inquiryAction,localInquiries,deliverNotice} from './inquiries.ts';
import {terms} from '../src/domain/inquiries.ts';

function setup(t){
  const dir=mkdtempSync(join(tmpdir(),'qs-inquiries-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const repo=localInquiries(dir);
  const input={requestId:randomUUID(),terms,origin:'brief',lang:'ru',currency:'EUR',service:'web',action:'demoInquiry'};
  const run=data=>inquiryAction(repo,data);
  return {repo,input,run};
}

test('Demo requires allowlisted input, idempotency and no contact details',t=>{
  const {repo,input,run}=setup(t);
  for(const values of [{contact:'test@example.org'},{terms:'invalid'},{origin:'other'},{lang:'bad'},{currency:'BAD'},{service:'private'},{requestId:'bad'}]) {
    assert.throws(()=>run({...input,...values}));
  }
  assert.equal(repo.read().items.length,0);
  assert.deepEqual(run(input),run(input));
  assert.throws(()=>run({...input,lang:'en'}));
  assert.equal(repo.read().queue.length,1);
  assert.equal(repo.read().items.length,1);
});
test('Version conflict, status history and proposal snapshots',t=>{
  const {repo,input,run}=setup(t);
  const {id}=run(input);
  const change={action:'saveInquiry',id,version:1,owner:'demo',status:'Оценка',note:'test',reminder:'2030-10-24'};
  assert.throws(()=>run({...change,reminder:'2026-02-31'}));
  assert.throws(()=>run({...change,status:'no'}));
  const result=run(change);
  assert.equal(result.history[0].status,'Оценка');
  assert.throws(()=>run(change),/изменилась/);
  const proposal={lang:'en',amount:501,contractor:'demo',client:'demo',goal:'demo',scope:'demo',excluded:'demo',schedule:'demo',currency:'EUR',payment:'demo',expires:'2030-10-31'};
  const submit={id,version:2,action:'saveProposal',proposal};
  assert.throws(()=>run({...submit,proposal:{...proposal,amount:-1}}));
  run(submit);
  run({...submit,version:3,proposal:{...proposal,amount:101,currency:'USD'}});
  const item=repo.read().items[0];
  assert.equal(item.version,4);
  assert.deepEqual(item.proposals.map(p=>[p.number,p.amount,p.currency]),[[2,101,'USD'],[1,501,'EUR']]);
});
test('Disabled notifications and failed delivery keep the original inquiry',async t=>{
  const {repo,input,run}=setup(t);
  const {id}=run(input);
  await deliverNotice(repo,id,()=>assert.fail('disabled'));
  repo.update(state=>{state.queue[0].state='pending';});
  await assert.rejects(deliverNotice(repo,id,async()=>{throw Error('offline');}));
  assert.equal(repo.read().queue[0].state,'pending');
  assert.equal(repo.read().items[0].id,id);
  await deliverNotice(repo,id,async(...args)=>assert.deepEqual(args,[id]));
  await deliverNotice(repo,id,()=>assert.fail('duplicate'));
});
