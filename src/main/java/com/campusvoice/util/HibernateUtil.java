package com.campusvoice.util;

import org.hibernate.SessionFactory;
import org.hibernate.cfg.Configuration;

/**
 * Manages the application-wide Hibernate SessionFactory.
 * Loads database credentials securely from environment variables:
 *   - DB_USERNAME (required)
 *   - DB_PASSWORD (required)
 *   - DB_URL      (optional; defaults to hibernate.cfg.xml URL)
 */
public final class HibernateUtil {

    private static volatile SessionFactory sessionFactory;

    private HibernateUtil() {
    }

    /**
     * Returns the singleton SessionFactory, building it on first access.
     */
    public static SessionFactory getSessionFactory() {
        if (sessionFactory == null) {
            synchronized (HibernateUtil.class) {
                if (sessionFactory == null) {
                    sessionFactory = buildSessionFactory();
                }
            }
        }
        return sessionFactory;
    }

    private static SessionFactory buildSessionFactory() {
        String dbUser = System.getenv("DB_USERNAME");
        String dbPassword = System.getenv("DB_PASSWORD");
        String dbUrl = System.getenv("DB_URL");

        if (dbUser == null || dbUser.isBlank() || dbPassword == null) {
            throw new IllegalStateException(
                "Database credentials are not configured. " +
                "Please set DB_USERNAME and DB_PASSWORD environment variables."
            );
        }

        try {
            Configuration configuration = new Configuration().configure("hibernate.cfg.xml");
            configuration.setProperty("hibernate.connection.username", dbUser.trim());
            configuration.setProperty("hibernate.connection.password", dbPassword);

            if (dbUrl != null && !dbUrl.isBlank()) {
                configuration.setProperty("hibernate.connection.url", dbUrl.trim());
            }

            return configuration.buildSessionFactory();
        } catch (Exception ex) {
            throw new ExceptionInInitializerError(
                "Failed to initialize Hibernate SessionFactory: " + ex.getMessage()
            );
        }
    }

    /**
     * Closes the SessionFactory when the web application stops.
     */
    public static void shutdown() {
        if (sessionFactory != null && !sessionFactory.isClosed()) {
            sessionFactory.close();
        }
    }
}
