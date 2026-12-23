FROM postgres:17-alpine@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325 AS vector
WORKDIR /build
ADD --checksum=sha256:4c51677b5620bce4544f06b34e354805ce05662be58927ae6119ce54c4d15952 https://codeload.github.com/pgvector/pgvector/tar.gz/refs/tags/v1.0.0 vector.tar.gz
# Use pgvector's portable dispatch and half conversion on musl without native Float16 limits.
RUN apk add --no-cache build-base \
 && tar -xzf vector.tar.gz --strip-components=1 \
 && make OPTFLAGS="-U__FLT16_MAX__ -DDISABLE_DISPATCH" with_llvm=no \
 && make OPTFLAGS="-U__FLT16_MAX__ -DDISABLE_DISPATCH" with_llvm=no DESTDIR=/out install

FROM postgres:17-alpine@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325 AS runtime
# Keep the official init scripts, replacing their Go helper with Alpine's su-exec.
RUN apk add --no-cache --upgrade busybox busybox-binsh ssl_client su-exec \
 && test -x /sbin/su-exec \
 && rm /usr/local/bin/gosu \
 && sed -i 's/exec gosu postgres /exec su-exec postgres /' /usr/local/bin/docker-entrypoint.sh /usr/local/bin/docker-ensure-initdb.sh \
 && ! grep -q gosu /usr/local/bin/docker-*.sh
COPY --from=vector /out/usr/local/lib/postgresql/vector.so /usr/local/lib/postgresql/
COPY --from=vector /out/usr/local/share/postgresql/extension/ /usr/local/share/postgresql/extension/
COPY --from=vector /build/LICENSE /usr/local/share/licenses/pgvector/LICENSE
USER postgres
HEALTHCHECK --interval=5s --timeout=3s --retries=10 CMD pg_isready -h 127.0.0.1 -U "${POSTGRES_USER:-postgres}" -d "${POSTGRES_DB:-postgres}"
