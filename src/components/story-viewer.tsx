"use client";

import Link from "@/components/site-link";
import { useEffect,useState } from "react";
import { useSearchParams } from "next/navigation";

const API="https://mcn-newsroom-api.onrender.com";

function renderInlineStoryText(value:string){
 const parts=value.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g);
 return parts.map((part,index)=>{
  if(part.startsWith("**")&&part.endsWith("**"))return <strong key={index}>{part.slice(2,-2)}</strong>;
  if(part.startsWith("*")&&part.endsWith("*"))return <em key={index}>{part.slice(1,-1)}</em>;
  const link=part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
  if(link)return <a key={index} href={link[2]} target="_blank" rel="noreferrer">{link[1]}</a>;
  return <span key={index}>{part}</span>;
 });
}
function renderStoryBody(value:string){
 return value.split(/\n{2,}/).filter(block=>block.trim()).map((block,index)=>{
  const lines=block.split("\n");
  if(block.startsWith("### "))return <h3 key={index}>{renderInlineStoryText(block.slice(4))}</h3>;
  if(block.startsWith("## "))return <h2 key={index}>{renderInlineStoryText(block.slice(3))}</h2>;
  if(lines.every(line=>/^[-*]\s+/.test(line)))return <ul key={index}>{lines.map((line,i)=><li key={i}>{renderInlineStoryText(line.replace(/^[-*]\s+/,""))}</li>)}</ul>;
  if(lines.every(line=>/^\d+\.\s+/.test(line)))return <ol key={index}>{lines.map((line,i)=><li key={i}>{renderInlineStoryText(line.replace(/^\d+\.\s+/,""))}</li>)}</ol>;
  if(block.startsWith("> "))return <blockquote key={index}>{renderInlineStoryText(block.replace(/^>\s?/gm,""))}</blockquote>;
  return <p key={index}>{lines.map((line,i)=><span key={i}>{i>0&&<br/>}{renderInlineStoryText(line)}</span>)}</p>;
 });
}
type Article={slug:string;title:string;dek:string|null;body_text:string;category:string;featured_image_url:string|null;featured_image_alt:string|null;published_at:string;seo_title:string|null;seo_description:string|null};
export default function StoryViewer(){
 const params=useSearchParams();const slug=params.get("slug");
 const [article,setArticle]=useState<Article|null>(null);const [error,setError]=useState("");const [loading,setLoading]=useState(true);
 useEffect(()=>{if(!slug){setError("No article was selected.");setLoading(false);return;}const controller=new AbortController();
  (async()=>{const token=window.sessionStorage.getItem("mcn_advanced_access_token");let response:Response|null=null;if(token){response=await fetch(API+"/api/advanced/articles/"+encodeURIComponent(slug),{signal:controller.signal,headers:{Authorization:"Bearer "+token}});}if(!response||!response.ok){response=await fetch(API+"/api/articles/"+encodeURIComponent(slug),{signal:controller.signal});}const data=await response.json();if(!response.ok)throw new Error(data.error||"Article not found.");setArticle(data.article);})()
   .catch(e=>{if(e.name!=="AbortError")setError(e.message);}).finally(()=>setLoading(false));
  return()=>controller.abort();
 },[slug]);
 return <main className="story-page"><div className="wrap story-wrap"><Link href="/latest/" className="back-link">← Back to latest stories</Link>
  {loading?<p>Loading article…</p>:error?<div className="empty-stories"><strong>{error}</strong><p>The article may have been removed or is not yet published.</p></div>:article&&<article className="story-article">
   <div className="eyebrow">{article.category} · PUBLIC INTEREST REPORTING</div><h1>{article.title}</h1>{article.dek&&<p className="story-dek">{article.dek}</p>}
   <time dateTime={article.published_at}>{new Date(article.published_at).toLocaleDateString("en-NG",{day:"numeric",month:"long",year:"numeric"})}</time>
   {article.featured_image_url&&<img className="story-image" src={article.featured_image_url} alt={article.featured_image_alt||""}/>}
   <div className="story-body">{renderStoryBody(article.body_text||"")}</div>
   <p className="story-disclosure">This report is published under the Masses Coalition of Nigeria editorial standards. Contact the newsroom to submit a correction or response.</p>
   <Link href="/contact/" className="text-button">Contact the newsroom →</Link>
  </article>}
 </div></main>;
}
