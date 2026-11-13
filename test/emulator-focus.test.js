import test from 'node:test';
import assert from 'node:assert/strict';
import {backgroundAnrPackage} from '../scripts/emulator-focus.mjs';

test('emulator focus recovery recognizes only the known background ANR owners',()=>{
 for(const owner of ['com.google.android.apps.nexuslauncher','com.google.android.apps.messaging']){
  const windows=`  mCurrentFocus=Window{fac8a9e u0 Application Not Responding: ${owner}}\n  mFocusedApp=ActivityRecord{226621691 u0 dk.pigeonarmy.ocheclub.preview/dk.pigeonarmy.ocheclub.MainActivity t9}`;
  assert.equal(backgroundAnrPackage(windows),owner);
 }
});
test('emulator recovery never hides an app ANR or an unrelated focus failure',()=>{
 for(const owner of ['dk.pigeonarmy.ocheclub.preview','dk.pigeonarmy.ocheclub','com.android.systemui','com.example.other','com.google.android.apps.messaging.other']){
  assert.equal(backgroundAnrPackage(`mCurrentFocus=Window{1 u0 Application Not Responding: ${owner}}`),null);
 }
 assert.equal(backgroundAnrPackage('mCurrentFocus=Window{1 u0 dk.pigeonarmy.ocheclub.preview/MainActivity}\nWindow{2 u0 Application Not Responding: com.google.android.apps.messaging}'),null);
 assert.equal(backgroundAnrPackage('Window{2 u0 Application Not Responding: com.google.android.apps.messaging}'),null);
 assert.equal(backgroundAnrPackage(''),null);
});
