FROM cgr.dev/chainguard/node@sha256:707831aeb4f176a0acc04436a846375386fed235be646d51828ba1cce53afa52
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
