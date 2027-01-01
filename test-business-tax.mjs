import test from 'node:test';
import assert from 'node:assert/strict';
import {courses,sources,grade} from './public/business-tax/courses.mjs';
import {readFileSync} from 'node:fs';
test('three independent nine-week courses with original lectures, assignments, references and quizzes',()=>{
 assert.equal(courses.length,3);assert.equal(new Set(courses.map(c=>c.id)).size,3);
 for(const c of courses){assert.equal(c.lessons.length,9);assert.equal(c.quiz.length,5);assert.ok(c.project.length>40);
 for(const l of c.lessons){assert.ok(l.lecture.length>180);assert.ok(l.assignment.length>30);assert.ok(l.refs.length>0);for(const r of l.refs)assert.ok(sources[r],r)}
 for(const q of c.quiz){assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);assert.ok(q.answer>=0&&q.answer<4);assert.ok(q.why)}
 }
});
test('mastery threshold and invalid submissions',()=>{for(const c of courses){const full=c.quiz.map(q=>q.answer);assert.deepEqual(grade(c,full),{correct:5,percent:100,passed:true});
 const wrong=[...full];wrong[0]=(wrong[0]+1)%4;assert.equal(grade(c,wrong).passed,true);wrong[1]=(wrong[1]+1)%4;assert.equal(grade(c,wrong).passed,false);assert.throws(()=>grade(c,[0]));}});
test('CSP-compatible page and local resources',()=>{const h=readFileSync('public/business-tax/index.html','utf8');assert.match(h,/lang="en"/);assert.doesNotMatch(h,/<script(?![^>]*src)/);for(const file of ['academy.css','academy.mjs','courses.mjs'])assert.ok(readFileSync('public/business-tax/'+file,'utf8').length>100);});
