export const metadata={title:"Sign-in unavailable — Superior MI Hub"};
export default function SignInError(){
 return <><h1>Sign-in could not be completed</h1><section className="panel"><p>The authentication request was not completed or is no longer valid. Start a fresh sign-in from this Hub.</p><div className="actions"><a className="button" href="/sign-in">Try again</a><a href="/account-help">Account access help</a><a href="/">Return to Hub</a></div></section><p>If the problem continues, contact the Superior MI staging administrator. Do not share authentication codes, tokens or cookies.</p></>;
}
