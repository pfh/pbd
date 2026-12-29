
Constraints need an activation step.


Claude mentioned the existence of XPBD for, eg, springs
https://matthias-research.github.io/pages/publications/XPBD.pdf
This also seems to indicate PBD is being used rather imprecisely for elastic constraints. Not what I want.


# Notes on building

```
npm run build
npx http-server dist -a 127.0.0.1 -o
```

# Notes on setting up an LLM hole

On the hole machine:

```
git init --object-format=sha256 -b main
git config receive.denyCurrentBranch updateInstead
```

On the main development machine:

```
git remote add hole ssh://name-of-hole/root/pbd

git push hole
```
