FROM cgr.dev/chainguard/node@sha256:002595199e4edacc1e5d4a8d5cdd926308e54194714b2675bd5ca542de6441fe
ARG REVISION
ARG ROLE
LABEL org.opencontainers.image.source="https://github.com/fabianmagrini/footballfan-platform" \
      org.opencontainers.image.revision=$REVISION \
      org.opencontainers.image.title=$ROLE
WORKDIR /app
COPY . .
WORKDIR /app/apps/$ROLE
USER 65532
ENV NODE_ENV=production
HEALTHCHECK --interval=30s --timeout=5s CMD ["/usr/bin/node","dist/check.mjs"]
ENTRYPOINT ["/usr/bin/node"]
CMD ["dist/main.js"]
