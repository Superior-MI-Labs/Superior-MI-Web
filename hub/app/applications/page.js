import {PublicAppLibrary} from "../public-app-library";

export const metadata={title:"Applications · Superior MI Hub"};

export default function Applications(){
 return <div className="library-page"><h1>Application library</h1><p>Browse our public development projects. This directory is available without signing in; it does not show personal connections or permissions.</p><PublicAppLibrary/></div>;
}
