package com.campusvoice.dao;

import com.campusvoice.model.Feedback;
import com.campusvoice.util.HibernateUtil;
import org.hibernate.Session;
import org.hibernate.Transaction;
import org.hibernate.query.MutationQuery;
import org.hibernate.query.Query;

import java.util.List;

/**
 * Data Access Object (DAO) for Feedback entities using Hibernate ORM.
 */
public class FeedbackDAO {

    /**
     * Persists a new Feedback record in MySQL and returns the saved entity with generated ID.
     */
    public Feedback saveFeedback(Feedback feedback) {
        Transaction tx = null;
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            tx = session.beginTransaction();
            session.persist(feedback);
            tx.commit();
            return feedback;
        } catch (Exception ex) {
            if (tx != null && tx.isActive()) {
                tx.rollback();
            }
            throw ex;
        }
    }

    /**
     * Retrieves all feedback records sorted by newest first.
     */
    public List<Feedback> getAllFeedback() {
        return getAllFeedback("newest");
    }

    /**
     * Retrieves all feedback records sorted by either "upvotes" or "newest".
     */
    public List<Feedback> getAllFeedback(String sort) {
        String orderClause = buildOrderClause(sort);
        String hql = "FROM Feedback f " + orderClause;

        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            Query<Feedback> query = session.createQuery(hql, Feedback.class);
            return query.list();
        }
    }

    /**
     * Retrieves a single feedback record by primary key ID, or null if not found.
     */
    public Feedback getFeedbackById(int id) {
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            return session.get(Feedback.class, id);
        }
    }

    /**
     * Retrieves feedback records matching an exact category, sorted by newest first.
     */
    public List<Feedback> getFeedbackByCategory(String category) {
        return getFeedbackByCategory(category, "newest");
    }

    /**
     * Retrieves feedback records matching an exact category with sorting.
     */
    public List<Feedback> getFeedbackByCategory(String category, String sort) {
        String orderClause = buildOrderClause(sort);
        String hql = "FROM Feedback f WHERE f.category = :category " + orderClause;

        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            Query<Feedback> query = session.createQuery(hql, Feedback.class);
            query.setParameter("category", category);
            return query.list();
        }
    }

    /**
     * Searches feedback by keyword (title or description, case-insensitive),
     * optionally filtered by category and sorted by "upvotes" or "newest".
     */
    public List<Feedback> searchFeedback(String searchQuery, String category, String sort) {
        boolean hasCategory = category != null && !category.isBlank() && !"All".equalsIgnoreCase(category);
        boolean hasSearch = searchQuery != null && !searchQuery.isBlank();

        StringBuilder hql = new StringBuilder("FROM Feedback f WHERE 1=1");
        if (hasCategory) {
            hql.append(" AND f.category = :category");
        }
        if (hasSearch) {
            hql.append(" AND (LOWER(f.title) LIKE :keyword OR LOWER(f.description) LIKE :keyword)");
        }
        hql.append(" ").append(buildOrderClause(sort));

        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            Query<Feedback> query = session.createQuery(hql.toString(), Feedback.class);
            if (hasCategory) {
                query.setParameter("category", category);
            }
            if (hasSearch) {
                String pattern = "%" + searchQuery.trim().toLowerCase() + "%";
                query.setParameter("keyword", pattern);
            }
            return query.list();
        }
    }

    /**
     * Atomically increments the vote count for a feedback record by 1.
     * Using an atomic UPDATE prevents lost updates under concurrent requests.
     *
     * @return the updated Feedback entity, or null if no record exists for the ID.
     */
    public Feedback upvoteFeedback(int id) {
        Transaction tx = null;
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            tx = session.beginTransaction();

            MutationQuery update = session.createMutationQuery(
                "UPDATE Feedback f SET f.votes = f.votes + 1 WHERE f.id = :id"
            );
            update.setParameter("id", id);
            int rowsAffected = update.executeUpdate();

            if (rowsAffected == 0) {
                tx.rollback();
                return null;
            }

            tx.commit();

            // Fetch fresh state in the same session after commit
            return session.get(Feedback.class, id);
        } catch (Exception ex) {
            if (tx != null && tx.isActive()) {
                tx.rollback();
            }
            throw ex;
        }
    }

    /**
     * Maps the sort parameter to a safe, whitelisted HQL ORDER BY clause.
     */
    private String buildOrderClause(String sort) {
        if ("upvotes".equalsIgnoreCase(sort) || "votes".equalsIgnoreCase(sort)) {
            return "ORDER BY f.votes DESC, f.createdAt DESC, f.id DESC";
        }
        return "ORDER BY f.createdAt DESC, f.id DESC";
    }
}
