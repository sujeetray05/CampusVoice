package com.campusvoice.dao;

import java.util.List;

import org.hibernate.Session;
import org.hibernate.Transaction;
import org.hibernate.query.MutationQuery;
import org.hibernate.query.Query;

import com.campusvoice.model.Feedback;
import com.campusvoice.util.HibernateUtil;

public class FeedbackDAO {

    // 1. CREATE: Save a new feedback in the database
    public Feedback saveFeedback(Feedback feedback) {

        Transaction tx = null;

        // Open Hibernate session
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {

            // Start transaction
            tx = session.beginTransaction();

            // Insert feedback into database
            session.persist(feedback);

            // Permanently save changes
            tx.commit();

            // Return saved feedback
            return feedback;

        } catch (Exception ex) {

            // Undo transaction if an error occurs
            if (tx != null && tx.isActive()) {
                tx.rollback();
            }

            throw ex;
        }
    }


    // 2. READ: Get all feedback, newest first
    public List<Feedback> getAllFeedback() {

        return getAllFeedback("newest");
    }


    // 3. READ: Get all feedback according to sorting type
    public List<Feedback> getAllFeedback(String sort) {

        // Decide the sorting order
        String orderClause = buildOrderClause(sort);

        // HQL query to retrieve feedback
        String hql = "FROM Feedback f " + orderClause;

        try (Session session = HibernateUtil.getSessionFactory().openSession()) {

            // Create HQL query
            Query<Feedback> query = session.createQuery(hql, Feedback.class);

            // Return all feedback as a List
            return query.list();
        }
    }


    // 4. READ: Find a particular feedback using its ID
    public Feedback getFeedbackById(int id) {

        try (Session session = HibernateUtil.getSessionFactory().openSession()) {

            // Return feedback if ID exists, otherwise null
            return session.get(Feedback.class, id);
        }
    }


    // 5. READ: Get feedback of a particular category
    public List<Feedback> getFeedbackByCategory(String category) {

        // Default sorting is newest first
        return getFeedbackByCategory(category, "newest");
    }


    // 6. READ: Get feedback by category with sorting
    public List<Feedback> getFeedbackByCategory(String category, String sort) {

        // Decide sorting order
        String orderClause = buildOrderClause(sort);

        // Find feedback matching the given category
        String hql = "FROM Feedback f WHERE f.category = :category " + orderClause;

        try (Session session = HibernateUtil.getSessionFactory().openSession()) {

            Query<Feedback> query = session.createQuery(hql, Feedback.class);

            // Pass category value into the query
            query.setParameter("category", category);

            // Return matching feedback records
            return query.list();
        }
    }


    // 7. READ: Search feedback using keyword and category
    public List<Feedback> searchFeedback(
            String searchQuery, String category, String sort) {

        // Check whether a specific category is selected
        boolean hasCategory = category != null
                && !category.isBlank()
                && !"All".equalsIgnoreCase(category);

        // Check whether the user entered a search keyword
        boolean hasSearch = searchQuery != null
                && !searchQuery.isBlank();

        // Create a dynamic HQL query
        StringBuilder hql = new StringBuilder(
                "FROM Feedback f WHERE 1=1"
        );

        // Add category filter if required
        if (hasCategory) {
            hql.append(" AND f.category = :category");
        }

        // Search keyword inside title or description
        if (hasSearch) {
            hql.append(" AND (LOWER(f.title) LIKE :keyword OR LOWER(f.description) LIKE :keyword)");
        }

        // Add sorting order
        hql.append(" ").append(buildOrderClause(sort));

        try (Session session = HibernateUtil.getSessionFactory().openSession()) {

            Query<Feedback> query = session.createQuery(
                    hql.toString(), Feedback.class
            );

            // Set category parameter
            if (hasCategory) {
                query.setParameter("category", category);
            }

            // Set search keyword parameter
            if (hasSearch) {

                String pattern = "%"
                        + searchQuery.trim().toLowerCase()
                        + "%";

                query.setParameter("keyword", pattern);
            }

            // Return search results
            return query.list();
        }
    }


    // 8. UPDATE: Increase the vote count by 1
    public Feedback upvoteFeedback(int id) {

        Transaction tx = null;

        try (Session session = HibernateUtil.getSessionFactory().openSession()) {

            tx = session.beginTransaction();

            // Increase votes for a particular feedback ID
            MutationQuery update = session.createMutationQuery(
                "UPDATE Feedback f SET f.votes = f.votes + 1 WHERE f.id = :id"
            );

            // Set feedback ID
            update.setParameter("id", id);

            // Execute UPDATE and return affected row count
            int rowsAffected = update.executeUpdate();

            // If no feedback exists with this ID
            if (rowsAffected == 0) {
                tx.rollback();
                return null;
            }

            // Save updated vote count
            tx.commit();

            // Return updated feedback object
            return session.get(Feedback.class, id);

        } catch (Exception ex) {

            if (tx != null && tx.isActive()) {
                tx.rollback();
            }

            throw ex;
        }
    }


    // 9. DELETE: Write your own delete method here

    // public boolean deleteFeedback(int id){
    //     try(Session session= HibernateUtil.getSessionFactory().openSession()){
    //         Transaction tx=session.beginTransaction();

    //         Feedback feedback=session.get(Feedback class, id);

    //         if(feedback != null){

    //             session.remove(feedback);

    //              tx.commit();

    //            return true;
    //         }
    //         tx.rollback();

    //         return false;
           
    //     }catch(Exception e){
    //         e.printStackTrace();

    //         return false;
    //     }



    // }



    // 10. HELPER: Decide the sorting order of feedback
    private String buildOrderClause(String sort) {

        // Sort by highest votes first
        if ("upvotes".equalsIgnoreCase(sort)
                || "votes".equalsIgnoreCase(sort)) {

            return "ORDER BY f.votes DESC, f.createdAt DESC, f.id DESC";
        }

        // Default: Sort by newest feedback first
        return "ORDER BY f.createdAt DESC, f.id DESC";
    }
}