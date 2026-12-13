// Pages can change versions while a tab is open. Retry a failed external
// model or texture once outside the browser cache. Preserve inline data URLs.
export async function loadAsset(loader,url){
 try{return await loader.loadAsync(url)}
 catch(error){
  if(!url.startsWith('./'))throw error
  try{return await loader.loadAsync(url+'?retry='+Date.now())}
  catch{throw Error('Could not load '+url.split('/').pop())}
 }
}
