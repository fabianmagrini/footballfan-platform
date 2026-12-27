variable "auth0" {
  description = "Optional public SPA settings and pinned versions of existing restricted database secrets."
  type        = object({ issuer = string, client_id = string, session_version = string, community_version = string, editor_version = string })
  default     = null
  validation {
    condition     = var.auth0 == null ? true : var.profile != null && can(regex("^https://[a-z0-9][a-z0-9-]*([.][a-z0-9-]+)*[.]auth0[.]com/$", var.auth0.issuer)) && can(regex("^[A-Za-z0-9_-]{8,128}$", var.auth0.client_id)) && alltrue([for v in [var.auth0.session_version, var.auth0.community_version, var.auth0.editor_version] : can(regex("^[1-9][0-9]*$", v))])
    error_message = "Require a hosted profile, HTTPS Auth0 tenant issuer, public client ID and pinned database secret versions."
  }
}
locals {
  identity_env = var.auth0 == null ? {} : { FF_AUTH0_ISSUER = var.auth0.issuer, FF_AUTH0_CLIENT_ID = var.auth0.client_id }
  identity_secrets = var.auth0 == null ? {} : {
    SESSION_DATABASE_URL   = { name = "ff-session-db", version = var.auth0.session_version }
    COMMUNITY_DATABASE_URL = { name = "ff-community-db", version = var.auth0.community_version }
    EDITOR_DATABASE_URL    = { name = "ff-editor-db", version = var.auth0.editor_version }
  }
}
