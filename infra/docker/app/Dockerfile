FROM cgr.dev/chainguard/node@sha256:4099ba487b3ec8001387fb2f0f59d0961c4e59b386534a231ca42d85fd1960dc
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
