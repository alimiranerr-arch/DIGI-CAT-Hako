import test from "node:test";
import assert from "node:assert/strict";
import {CatTailControlSystem} from "./cat-tail-control-system.js";
test("tail counterbalances a turn",()=>{const r=new CatTailControlSystem({smoothing:1}).update({turn:.9,speed:.7,balance:.9},.016);assert.ok(r.tailYaw>0);assert.ok(r.tailCounterbalance>0);});
test("instability increases counterbalance",()=>{const s=new CatTailControlSystem({smoothing:1});const stable=s.update({speed:.3,balance:1},.016);const unstable=s.update({speed:.3,balance:.1,recovery:.8},.016);assert.ok(unstable.tailCounterbalance>stable.tailCounterbalance);});
test("fear and stress raise tension and lower relaxation",()=>{const r=new CatTailControlSystem({smoothing:1}).update({fear:1,stress:1},.016);assert.ok(r.tailTension>0);assert.ok(r.tailRelaxation<1);});
test("all motion channels remain bounded",()=>{const r=new CatTailControlSystem({smoothing:1}).update({turn:5,speed:3,balance:-2,recovery:4,stress:4,fear:4,angularMotion:5},.016);for(const k of ["tailYaw","tailPitch","tailSway","tailCounterbalance","tailTension","tailRelaxation","tailTipMotion"])assert.ok(r[k]>=-1&&r[k]<=1);});
test("reset restores neutral tail state",()=>{const s=new CatTailControlSystem();s.update({turn:1,speed:1,stress:1},.016);const r=s.reset();assert.equal(r.tailYaw,0);assert.equal(r.tailSway,0);assert.equal(r.tailRelaxation,1);});