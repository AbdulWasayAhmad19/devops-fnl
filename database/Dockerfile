# Database - PostgreSQL with the project schema baked in
FROM postgres:16-alpine

# Default credentials; override them at runtime (compose / Kubernetes secret)
ENV POSTGRES_DB=studentdb \
    POSTGRES_USER=student_admin \
    POSTGRES_PASSWORD=student_pass \
    PGDATA=/var/lib/postgresql/data/pgdata

# Scripts in this directory run once, when the data directory is first created
COPY init.sql /docker-entrypoint-initdb.d/01-init.sql

EXPOSE 5432

HEALTHCHECK --interval=10s --timeout=5s --start-period=10s --retries=5 \
  CMD pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB" || exit 1
