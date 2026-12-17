import handler from '../api/live.js'
import assert from 'node:assert/strict'
import {mock} from 'node:test'
mock.timers.enable({apis:['Date'],now:1000000})
async function call(action,{token,code,phase,round}={},extra={},fail=false){
 let v
 await handler({headers:{'content-type':'application/json'},method:'POST',body:{action,code,token,phase,round,...extra}},{setHeader(){},end(data){v=JSON.parse(data)}})
 assert.equal(Boolean(v.error),fail,v.error||action)
 return v
}
let host=await call('create',{}, {seconds:15})
const pin={code:host.code}
const students=await Promise.all(Array.from({length:30},(_,i)=>call('join',pin,{name:'Оқушы '+i})))
await call('join',pin,{name:'Оқушы 0'},true)
await call('next',students[0],{},true)
host=await call('next',host)
assert.equal(host.players.length,30)
assert.equal(host.correct,undefined)
const a=await call('read',students[0])
const v=await call('answer',a,{pick:1})
assert.equal(v.points,undefined)
await call('answer',a,{pick:1},true)
mock.timers.tick(15001)
await call('answer',{...students[1],round:host.round},{pick:1},true)
host=await call('read',host)
assert.equal(host.phase,'review')
assert.equal(host.count,1)
assert.equal((await call('read',a)).points,1000)
host=await call('next',host)
await call('answer',a,{pick:1},true)
await call('close',host)
await call('read',a,{},true)
mock.timers.reset()
console.log('30 participants, host permissions, duplicates, timeout, stale answers and closure OK')
