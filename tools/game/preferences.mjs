import {initialQuality} from './quality.mjs'
export function preferences(){
 let sound=true,motion=true
 try{
  sound=localStorage.getItem('lowline-sound')!=='off'
  motion=localStorage.getItem('lowline-motion')!=='off'
 }catch{}
 return {quality:initialQuality(),sound,motion}
}
export function remember(name,value){
 try{localStorage.setItem('lowline-'+name,typeof value==='boolean'?value?'on':'off':value)}catch{}
}
