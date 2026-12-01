import "./style.css";
export const metadata={title:"Superior MI Hub — Staging",robots:{index:false,follow:false}};
export default function Layout({children}){
 return <html lang="en"><body><header><div className="hub-brand"><a href="/"><strong>Superior MI</strong></a><span>Account Hub · Staging</span></div><nav aria-label="Hub navigation"><a href="/">Home</a><a href="/applications">Applications</a><a href="/account">Account</a></nav></header><main>{children}</main><footer><a href="https://superior-mi-labs.github.io/Superior-MI-Web/">Explore Superior MI</a><span>Private development environment</span></footer></body></html>;
}
