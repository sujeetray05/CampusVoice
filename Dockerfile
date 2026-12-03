# Stage 1: Build application
FROM eclipse-temurin:25-jdk AS build

WORKDIR /app

RUN apt-get update && apt-get install -y maven \
    && rm -rf /var/lib/apt/lists/*

COPY pom.xml .
COPY src ./src

RUN mvn clean package

# Stage 2: Run application
FROM tomcat:10.1-jdk25-temurin

RUN sed -i 's/port="8005"/port="-1"/' /usr/local/tomcat/conf/server.xml

RUN rm -rf /usr/local/tomcat/webapps/*

COPY --from=build /app/target/CampusVoice.war /usr/local/tomcat/webapps/CampusVoice.war

ENV CATALINA_OPTS="-Xms64m -Xmx256m"

EXPOSE 8080

CMD ["catalina.sh", "run"]
