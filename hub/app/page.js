import {PublicAppLibrary} from "./public-app-library";
export default function Home(){
 return <><h1>One account. Connected tools.</h1><p>Superior MI Hub is the account entry point for our ecosystem. This staging trial tests registration and sign-in only.</p><section className="panel"><h2>Your Superior MI account</h2><p>Use WorkOS to create or access your account. Connecting an account does not grant access to your computer, files or applications.</p><div className="actions"><a className="button" href="/sign-in">Sign in</a><a className="button" href="/sign-up">Create account</a></div></section><p><a href="/account">Open account</a></p><PublicAppLibrary/></>;
}
