// Keep failed tagged checks inspectable with ordinary private Git access too.
import {execFileSync} from 'node:child_process';

if(process.env.GITHUB_ACTIONS!=='true')throw new Error('CI records are written only by GitHub Actions.');
const {TAG,GITHUB_SHA:sourceCommit,GITHUB_REPOSITORY:repository,GITHUB_RUN_ID:runId}=process.env;
if(!/^v\d+\.\d+\.\d+-alpha\.\d+$/.test(TAG||'')||! /^[a-f0-9]{40}$/.test(sourceCommit||'')||!/^\d+$/.test(runId||'')||!repository)throw new Error('Missing CI identity.');
const gh=(...args)=>execFileSync('gh',args,{encoding:'utf8',maxBuffer:8*1024*1024});
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const jobs=JSON.parse(gh('api',`repos/${repository}/actions/runs/${runId}/jobs`)).jobs.filter(job=>job.conclusion==='failure');
const failures=jobs.map(job=>{
 const annotations=JSON.parse(gh('api',new URL(job.check_run_url).pathname+'/annotations'));
 let emulatorLog;
 if(job.steps.some(step=>step.conclusion==='failure'&&/emulator|actual APK on Android/i.test(step.name))){
  try{
   const log=gh('api',`repos/${repository}/actions/jobs/${job.id}/logs`,'--allow-escape-sequences').replace(/\x1b\[[0-?]*[ -/]*[@-~]/g,'');
   const start=Math.max(log.lastIndexOf('##[group]Run reactivecircus/android-emulator-runner@'),log.lastIndexOf('##[group]Run bash scripts/prepare-emulator.sh'));
   emulatorLog=log.slice(Math.max(0,start)).slice(0,180000).replace(/(https?:\/\/[^\s?]+)\?[^\s]+/g,'$1?<query omitted>');
  }catch(error){emulatorLog='Startup log could not be read: '+error.message;}
 }
 return {name:job.name,conclusion:job.conclusion,
  steps:job.steps.filter(step=>step.conclusion==='failure').map(({name,conclusion})=>({name,conclusion})),
  annotations:annotations.map(({annotation_level,title,message})=>({level:annotation_level,title,message})),...(emulatorLog?{emulatorLog}:{})};
});
const proof={version:1,releaseTag:TAG,sourceCommit,runId,runUrl:`https://github.com/${repository}/actions/runs/${runId}`,conclusion:'failure',failures};
execFileSync('gh',['auth','setup-git'],{stdio:'inherit'});
git('config','user.name','github-actions[bot]');
git('config','user.email','41898282+github-actions[bot]@users.noreply.github.com');
const noteRef=`refs/notes/oche-preview-failures/${runId}`;
if(git('ls-remote','origin',noteRef))throw new Error('An immutable failure record already exists for this run.');
execFileSync('git',['notes',`--ref=${noteRef}`,'add','-F','-',sourceCommit],{input:JSON.stringify(proof,null,2)+'\n',stdio:['pipe','inherit','inherit']});
git('push','origin',noteRef);
console.log(`Failed tagged check details recorded in ${noteRef}.`);
