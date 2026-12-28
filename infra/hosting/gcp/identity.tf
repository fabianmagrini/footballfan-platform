variable "identity" {
  description = "Optional Google client ID and pinned versions of existing restricted database secrets."
  type        = object({ identity_version = string, secret_version = string, google_version = string, client_id = string, session_version = string, community_version = string, editor_version = string })
  default     = null
  validation {
    condition     = var.identity == null ? true : var.profile != null && can(regex("^[A-Za-z0-9_-]+[.]apps[.]googleusercontent[.]com$", var.identity.client_id)) && alltrue([for v in [var.identity.identity_version, var.identity.secret_version, var.identity.google_version, var.identity.session_version, var.identity.community_version, var.identity.editor_version] : can(regex("^[1-9][0-9]*$", v))])
    error_message = "Require a hosted profile, Google client ID and pinned database secret versions."
  }
}
locals {
  identity_env = var.identity == null ? {} : { FF_GOOGLE_CLIENT_ID = var.identity.client_id }
  identity_secrets = var.identity == null ? {} : {
    IDENTITY_DATABASE_URL   = { name = "ff-identity-db", version = var.identity.identity_version }
    FF_IDENTITY_SECRET      = { name = "ff-identity-secret", version = var.identity.secret_version }
    FF_GOOGLE_CLIENT_SECRET = { name = "ff-google-secret", version = var.identity.google_version }
    SESSION_DATABASE_URL    = { name = "ff-session-db", version = var.identity.session_version }
    COMMUNITY_DATABASE_URL  = { name = "ff-community-db", version = var.identity.community_version }
    EDITOR_DATABASE_URL     = { name = "ff-editor-db", version = var.identity.editor_version }
  }
}
