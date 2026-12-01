import { describe,expect,it } from 'vitest'
import { withDefaults } from './rehydrate'
describe('previous-release notebook',()=>{
  it('preserves choices while filling new nested fields',()=>{
    const initial={org:{pools:{kits:4,mentorHours:8},log:['welcome']},budget:{rate:.5}}
    expect(withDefaults(initial,{org:{pools:{kits:0},log:[]}})).toEqual({org:{pools:{kits:0,mentorHours:8},log:[]},budget:{rate:.5}})
  })
  it('repairs malformed container values and ignores object-prototype keys',()=>{
    expect(withDefaults({notes:[],clock:{day:3}},JSON.parse('{"notes":null,"clock":"bad","__proto__":5}'))).toEqual({notes:[],clock:{day:3}})
  })
})
