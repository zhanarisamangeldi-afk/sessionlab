const {test}=require('node:test'), assert=require('node:assert/strict');
const E=require('../engine.js');require('../course.js');
const near=(a,b,t=1e-4)=>assert.ok(Math.abs(a-b)<t, String(a));
test('90 source questions, unique IDs, every answer present',()=>{const Q=global.COURSE;assert.equal(Q.length,90);assert.equal(new Set(Q.map(x=>x.id)).size,90);assert.ok(Q.every(q=>q.title&&q.topic&&q.answer.length&&q.short));});
test('Arrhenius and inverse',()=>{const f=E.formulas[2][3];near(f(50,300,310)[0],1.90912);near(f(50,310,300)[0],.52380);assert.equal(f(50,0,310),null)});
test('gas and Gibbs',()=>{near(E.formulas[0][3](1,300,.025)[0],99773.551416);near(E.formulas[1][3](-20,-35,298.15)[0],-9.56475)});
test('adsorption with units and invalid concentration rejected',()=>{const f=E.formulas[4][3];near(f(.020,.005,200,2)[0],1.5);assert.equal(f(.002,.005,200,2),null);near(E.langmuir(0,.65,6),0);assert.ok(E.langmuir(9,.65,6)<6)});
test('Stokes radius squared and Faraday mass',()=>{const f=E.formulas[5][3];near(f(50,1000,1)[0]/f(25,1000,1)[0],4);near(E.formulas[6][3](63.546,1,600,2)[0],0.19758)});
test('decimal comma, empty input, search and quiz integrity',()=>{near(E.readNum('1,50'),1.5);assert.ok(Number.isNaN(E.readNum(' ')));assert.match(E.find('Гесс',COURSE)[0].title,/Гесс/);assert.ok(E.quiz.every(x=>x[2][x[3]]&&x[4]))});
