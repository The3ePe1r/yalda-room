# Open-source release checklist

Base: the deployed winter-snow-detail version (eebb4921aaec31fbcf2dc234860dc4b7e08aa8bf).
This preparation branch changes documentation only; production is unchanged.

- [x] Identify the current game source and provide local run instructions.
- [x] Prepare MIT license for the original code (owner to confirm before release).
- [x] Identify asset clearance requirements.
- [ ] Verify copyright ownership and redistribution rights for fonts/images.
- [ ] Scan every branch, tag and reachable historical commit for credentials,
  private links, personal information, databases and generated production data.
  Review issue/PR contents, attachments and Actions logs as well.
- [ ] Rotate any exposed credentials before publication.
- [ ] Review hardcoded infrastructure URLs, personal identifiers and CI settings.
- [ ] Review dependency vulnerabilities and complete an independent clean build.
- [ ] Publish a clean, reviewed snapshot to a new public repository (recommended),
  or make this repository public only after the entire history is cleared.
- [ ] Keep live credentials and production storage separate from the public repo.

Do not rewrite or delete existing history or change production deployment
settings as part of this preparation.
