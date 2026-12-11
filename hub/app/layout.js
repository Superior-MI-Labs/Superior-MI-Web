import "./style.css";
export const metadata={title:"Superior MI Hub · Staging",robots:{index:false,follow:false}};
export default function Layout({children}){
 return <html lang="en"><body><a className="skip-link" href="#main-content">Skip to content</a><header><div className="hub-brand"><a href="/" aria-label="Superior MI Hub home"><span className="brand-mark" aria-hidden="true">SM</span><strong>Superior MI</strong></a><span className="brand-context">Account Hub · Staging</span></div><nav aria-label="Hub navigation"><a href="/">Home</a><a href="/applications">Applications</a><a href="/account">Account</a></nav></header><main id="main-content" tabIndex={-1}>{children}</main><footer><a href="https://superior-mi-labs.github.io/Superior-MI-Web/" rel="noreferrer">Explore Superior MI</a><a href="/account-help">Account access help</a><span>Private development environment</span></footer></body></html>;
}
