# StarFlow Group

Professional Property & Technology Solutions in Johannesburg, Pretoria, Sandton, and across Gauteng.

## Configure the chatbot

The website is static, so keep the OpenRouter API key in the Cloudflare Worker and never add it to `index.html`.

1. In Cloudflare, create a Worker named `starflow-openrouter-proxy` and deploy the code in `worker/index.js`.
2. In the Worker settings, add an encrypted secret named `OPENROUTER_API_KEY` with a newly generated OpenRouter key, then redeploy.
3. Copy the Worker `workers.dev` URL and replace `YOUR_SUBDOMAIN` in `OPENROUTER_PROXY_URL` near the top of the script in `index.html`.
4. Commit and push the website change to publish it on GitHub Pages.

The Worker only accepts browser requests from `https://starflowgroup-cmd.github.io` and limits messages to 2,000 characters. CORS is not authentication; configure a Cloudflare rate-limiting rule for the Worker endpoint and monitor OpenRouter usage. Revoke any API key that has been pasted into chat or committed to source control.
