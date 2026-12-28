import { contribute, defineFacet, SIGN_IN_STORAGE } from "@earendil-works/pi-roam/v1";
import { PageHeadScripts } from "@earendil-works/pi-roam/v1/server";
import { deviceSignIn } from "./plugin.ts";
import { signedOutScript } from "./signed-out.ts";

export default defineFacet((host) => {
	contribute(host, deviceSignIn.id("paste-link"), (self) => {
		self.contribute(PageHeadScripts, { when: "signedOut", source: signedOutScript(SIGN_IN_STORAGE) });
	});
});
