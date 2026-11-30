import "./style.css";
export const metadata={title:"Superior MI Hub — Staging",robots:{index:false,follow:false}};
export default function Layout({children}){
 return <html lang="en"><body><header><strong>Superior MI</strong><span>Account Hub · Staging</span></header><main>{children}</main><footer><a href="https://superior-mi-labs.github.io/Superior-MI-Web/">Explore Superior MI</a><span>Private development environment</span></footer></body></html>;
}
