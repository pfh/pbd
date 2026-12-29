
Constraints need an activation step.


Claude mentioned the existence of XPBD for, eg, springs
https://matthias-research.github.io/pages/publications/XPBD.pdf

# Notes on setting up an LLM hole

On hole machine:

```
git init --object-format=sha256 -b main
git config receive.denyCurrentBranch updateInstead
```

On main development machine:

```
git remote add hole ssh://name-of-hole/root/pbd

git push hole
```