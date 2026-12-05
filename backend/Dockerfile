# syntax=docker/dockerfile:1

# ---- Build stage: compile and package the jar ----
FROM eclipse-temurin:25-jdk-alpine AS build
WORKDIR /workspace

# Dependencies first, so they're cached until pom.xml changes.
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN --mount=type=cache,target=/root/.m2 ./mvnw -B -q dependency:go-offline

COPY src/ src/
# Tests are run outside the image (./mvnw test): they need Docker for Testcontainers.
RUN --mount=type=cache,target=/root/.m2 ./mvnw -B -q package -DskipTests \
    && cp target/*.jar app.jar

# ---- Runtime stage: JRE only, non-root ----
FROM eclipse-temurin:25-jre-alpine
WORKDIR /app

RUN addgroup -S paiso && adduser -S -G paiso -H paiso
COPY --from=build --chown=paiso:paiso /workspace/app.jar app.jar
USER paiso

EXPOSE 8080
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"

HEALTHCHECK --interval=10s --timeout=3s --start-period=40s --retries=5 \
    CMD wget -qO- http://localhost:8080/actuator/health | grep -q '"UP"' || exit 1

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
