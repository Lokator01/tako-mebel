export const asset=(id:string)=>import.meta.env.BASE_URL+'images/'+id+'.webp';
export const swatch=(id:string)=>asset('swatch-'+id);
