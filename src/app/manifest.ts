import type {MetadataRoute} from "next";

export default function manifest():MetadataRoute.Manifest {
  return {
    id:"/",name:"Bloom",short_name:"Bloom",description:"A little space to grow.",
    start_url:"/",scope:"/",display:"standalone",background_color:"#fffcf5",theme_color:"#fffcf5",
    icons:[
      {src:"/icons/bloom-192.png",sizes:"192x192",type:"image/png",purpose:"any"},
      {src:"/icons/bloom-512.png",sizes:"512x512",type:"image/png",purpose:"any"},
      {src:"/icons/maskable-512.png",sizes:"512x512",type:"image/png",purpose:"maskable"},
    ],
  };
}
