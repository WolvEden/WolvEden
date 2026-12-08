export function publicationInstant(post,name=post.slug||"post"){
  if(!["draft","published","scheduled"].includes(post.status))throw Error(name+": invalid status");
  if(post.status==="draft")return null;
  const date=post.date;
  if(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw Error(name+": invalid date");
  const time=post.status==="scheduled"?post.publish_time:"00:00";
  if(typeof time!=="string"||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error(name+": scheduled posts need Publish Time (HH:mm, Bangkok)");
  return Date.parse(date+"T"+time+":00+07:00");
}

export function nextPublication(entries,now=Date.now()){
  let next=Infinity;
  for(const {name,post} of entries){
    const due=publicationInstant(post,name);
    if(due!==null&&due>now&&due<next)next=due;
  }
  return Number.isFinite(next)?new Date(next).toISOString():null;
}
