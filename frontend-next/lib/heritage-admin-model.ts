export type HallEntry = { id:string; name:string; role:string; years?:string|null; bio?:string|null; imagePath?:string|null; photoPath?:string|null };
export type MuseumEntry = { id:string; title:string; category:string; year?:number|null; description?:string|null; imagePath?:string|null };
export type HallForm = { name:string; role:string; years:string; bio:string; imagePath:string };
export type MuseumForm = { title:string; category:string; year:string; description:string; imagePath:string };
export const EMPTY_HALL_FORM:HallForm={name:'',role:'',years:'',bio:'',imagePath:''};
export const EMPTY_MUSEUM_FORM:MuseumForm={title:'',category:'artifact',year:'',description:'',imagePath:''};
export const MUSEUM_CATEGORIES=[{value:'artifact',label:'Artefakt'},{value:'photo',label:'Fotografija'},{value:'jersey',label:'Dres'},{value:'trophy',label:'Trofej'},{value:'document',label:'Dokument'},{value:'other',label:'Ostalo'}] as const;
export function hallToForm(item:HallEntry):HallForm{return{name:item.name??'',role:item.role??'',years:item.years??'',bio:item.bio??'',imagePath:item.imagePath??item.photoPath??''};}
export function hallBody(form:HallForm){return{name:form.name.trim(),role:form.role.trim(),years:form.years.trim()||null,bio:form.bio.trim()||null,imagePath:form.imagePath.trim()||null};}
export function museumToForm(item:MuseumEntry):MuseumForm{return{title:item.title??'',category:item.category??'artifact',year:item.year==null?'':String(item.year),description:item.description??'',imagePath:item.imagePath??''};}
export function museumBody(form:MuseumForm){return{title:form.title.trim(),category:form.category,year:form.year===''?null:Number(form.year),description:form.description.trim()||null,imagePath:form.imagePath.trim()||null};}
export function validHallForm(form:HallForm){return form.name.trim().length>0&&form.name.trim().length<=120&&form.role.trim().length>0&&form.role.trim().length<=120&&form.years.length<=60&&form.bio.length<=5000;}
export function validMuseumForm(form:MuseumForm){if(!form.title.trim()||form.title.trim().length>160||!MUSEUM_CATEGORIES.some(item=>item.value===form.category)||form.description.length>5000)return false;if(!form.year)return true;const year=Number(form.year);return Number.isInteger(year)&&year>=1850&&year<=2200;}
