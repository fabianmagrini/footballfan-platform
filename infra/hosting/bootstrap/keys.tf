resource "google_kms_key_ring" "state" {
  project    = google_project.isolated["state"].project_id
  name       = "terraform-state"
  location   = "australia-southeast1"
  depends_on = [google_project_service.required["state/cloudkms"]]
  lifecycle { prevent_destroy = true }
}

resource "google_kms_crypto_key" "state" {
  for_each                   = local.roots
  name                       = "tf-${each.key}"
  key_ring                   = google_kms_key_ring.state.id
  rotation_period            = "7776000s"
  destroy_scheduled_duration = "2592000s"
  lifecycle { prevent_destroy = true }
}

data "google_storage_project_service_account" "agent" {
  project    = google_project.isolated["state"].project_id
  depends_on = [google_project_service.required["state/storage"]]
}

resource "google_kms_crypto_key_iam_member" "storage" {
  for_each      = local.roots
  crypto_key_id = google_kms_crypto_key.state[each.key].id
  role          = "roles/cloudkms.cryptoKeyEncrypterDecrypter"
  member        = "serviceAccount:${data.google_storage_project_service_account.agent.email_address}"
}
