import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {stripTypeScriptTypes} from "node:module";
const source=readFileSync(new URL("../lib/period.ts",import.meta.url),"utf8");
const js=stripTypeScriptTypes(source);
const {periodNow,nextPeriod,nextRenewal,labelPeriod}=await import("data:text/javascript;base64,"+Buffer.from(js).toString("base64"));
const at=s=>new Date(s);
test("El ciclo comienza el 21 en hora de Colombia",()=>{
 assert.equal(periodNow(at("2026-12-21T04:59:59Z")),"2026-11");
 assert.equal(periodNow(at("2026-12-21T05:00:00Z")),"2026-12");
 assert.equal(periodNow(at("2027-01-20T18:00:00Z")),"2026-12");
 assert.equal(periodNow(at("2027-01-21T05:00:00Z")),"2027-01");
});
test("Cambio de año y febrero bisiesto",()=>{
 assert.equal(nextPeriod("2026-12"),"2027-01");
 assert.equal(nextPeriod("2028-02"),"2028-03");
 assert.equal(nextRenewal(at("2028-02-29T17:00:00Z")).days,21);
 assert.equal(nextRenewal(at("2027-02-28T17:00:00Z")).days,21);
 assert.match(labelPeriod("2026-12"),/diciembre.*2026/);
});
test("Cuenta regresiva y barra",()=>{
 assert.equal(nextRenewal(at("2026-12-21T12:00:00Z")).days,0);
 assert.equal(nextRenewal(at("2026-12-21T12:00:00Z")).progress,100);
 assert.equal(nextRenewal(at("2026-12-22T12:00:00Z")).days,30);
 assert.equal(nextRenewal(at("2026-12-20T12:00:00Z")).days,1);
 for(let day=1;day<=31;day++){
  const p=nextRenewal(at("2026-12-"+String(day).padStart(2,"0")+"T12:00:00Z")).progress;
  assert.ok(p>=0&&p<=100);
 }
});

test("Cobertura de varios meses y cruces de año",async()=>{
 const {coveredPeriods,overlaps,availableStarts}=await import("data:text/javascript;base64,"+Buffer.from(js).toString("base64"));
 assert.deepEqual(coveredPeriods("2026-11",3),["2026-11","2026-12","2027-01"]);
 assert.equal(overlaps(coveredPeriods("2026-12",3),coveredPeriods("2027-02",1)),true);
 assert.equal(overlaps(coveredPeriods("2026-12",2),coveredPeriods("2027-02",2)),false);
 assert.equal(availableStarts("2026-12")[6],"2027-06");
});

test("La celebración es exclusiva del ciclo y diciembre de 2026",async()=>{
 const {isChristmasPayment}=await import("data:text/javascript;base64,"+Buffer.from(js).toString("base64"));
 assert.equal(isChristmasPayment("2026-12",at("2026-12-21T18:00:00Z")),true);
 assert.equal(isChristmasPayment("2026-12",at("2027-01-01T05:00:00Z")),false);
 assert.equal(isChristmasPayment("2027-01",at("2026-12-25T18:00:00Z")),false);
 assert.equal(isChristmasPayment("2027-12",at("2027-12-25T18:00:00Z")),false);
});

test("Decoración limitada a diciembre de 2026 en Colombia",async()=>{
 const {isHolidaySeason}=await import("data:text/javascript;base64,"+Buffer.from(js).toString("base64"));
 assert.equal(isHolidaySeason(at("2026-12-01T04:59:59Z")),false);
 assert.equal(isHolidaySeason(at("2026-12-01T05:00:00Z")),true);
 assert.equal(isHolidaySeason(at("2027-01-01T04:59:59Z")),true);
 assert.equal(isHolidaySeason(at("2027-01-01T05:00:00Z")),false);
});
