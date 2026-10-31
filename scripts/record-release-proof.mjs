// Run only after the exact-APK build job and release publication succeed.
// A Git note makes that result readable through ordinary private Git access.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';

if(process.env.GITHUB_ACTIONS!=='true')throw new Error('Release proofs are recorded only by GitHub Actions.');
const {TAG,GITHUB_SHA:sourceCommit,GITHUB_REPOSITORY:repository,GITHUB_RUN_ID:runId}=process.env;
if(!/^v\d+\.\d+\.\d+-alpha\.\d+$/.test(TAG||'')||!/^[a-f0-9]{40}$/.test(sourceCommit||'')||!repository||!/^\d+$/.test(runId||''))throw new Error('Missing release identity.');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const noteRef='refs/notes/oche-preview-releases';
const downloaded=await mkdtemp(path.join(tmpdir(),'oche-published-'));
try{
 execFileSync('gh',['release','download',TAG,'--dir',downloaded],{stdio:'inherit'});
 const expected=(await readdir('release-assets')).sort(),actual=(await readdir(downloaded)).sort();
 if(expected.length!==4||JSON.stringify(actual)!==JSON.stringify(expected))throw new Error('Published release file list differs from tested artifacts.');
 const assets=[];
 for(const name of expected){
  const tested=await readFile(path.join('release-assets',name)),published=await readFile(path.join(downloaded,name));
  if(!tested.equals(published))throw new Error(`Published bytes differ from tested artifact: ${name}`);
  assets.push({name,bytes:published.length,sha256:createHash('sha256').update(published).digest('hex')});
 }
 const metadata=JSON.parse(await readFile(path.join(downloaded,'BUILD_INFO.json'),'utf8'));
 if(metadata.releaseTag!==TAG)throw new Error('Published build identity has a different tag.');
 const proof={version:1,releaseTag:TAG,sourceCommit,repository,runId,
  runUrl:`https://github.com/${repository}/actions/runs/${runId}`,
  buildJob:'success',androidApis:[35,36],publishedAssetsByteMatched:true,android:metadata.android,assets};
 // checkout uses persist-credentials:false. The job's existing scoped GH_TOKEN
 // is consumed by gh's credential helper, never placed in a remote URL or file.
 execFileSync('gh',['auth','setup-git'],{stdio:'inherit'});
 if(git('ls-remote','origin',noteRef))git('fetch','origin',`${noteRef}:${noteRef}`);
 let existing;
 try{existing=JSON.parse(git('notes',`--ref=${noteRef}`,'show',sourceCommit));}catch(error){if(error.status!==1)throw error;}
 if(existing){
  if(existing.releaseTag!==TAG||existing.sourceCommit!==sourceCommit||JSON.stringify(existing.assets)!==JSON.stringify(assets)||!existing.publishedAssetsByteMatched)throw new Error('An incompatible release proof already exists; it will not be replaced.');
  console.log('Existing release proof matches the verified published assets.');
 }else{
  git('config','user.name','github-actions[bot]');
  git('config','user.email','41898282+github-actions[bot]@users.noreply.github.com');
  execFileSync('git',['notes',`--ref=${noteRef}`,'add','-F','-',sourceCommit],{input:JSON.stringify(proof,null,2)+'\n',stdio:['pipe','inherit','inherit']});
  git('push','origin',noteRef);
  console.log(`Published files verified byte-for-byte; release proof saved in ${noteRef}.`);
 }
}finally{await rm(downloaded,{recursive:true,force:true});}
