FROM eclipse-temurin:24-jdk AS build
WORKDIR /build
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN sed -i 's/\r$//' mvnw
COPY src src
RUN sh mvnw -B -DskipTests package

FROM eclipse-temurin:24-jre
COPY --from=build /build/target/*.jar /app.jar
USER 10001
ENTRYPOINT ["java","-jar","/app.jar"]
