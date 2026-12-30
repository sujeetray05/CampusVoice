package com.campusvoice.servlet;

import java.io.IOException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.campusvoice.dao.FeedbackDAO;
import com.campusvoice.model.Feedback;
import com.campusvoice.util.JsonUtil;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.google.gson.JsonSyntaxException;

import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Servlet handling:
 *   GET  /api/feedback — Retrieve, filter, search, and sort feedback
 *   POST /api/feedback — Validate and persist new anonymous feedback
 */
@WebServlet("/api/feedback")
public class FeedbackServlet extends HttpServlet {

    private static final int MAX_TITLE_LENGTH = 200;
    private static final int MIN_DESC_LENGTH = 20;
    private static final int MAX_DESC_LENGTH = 500;

    private final FeedbackDAO feedbackDAO = new FeedbackDAO();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        try {
            String rawCategory = req.getParameter("category");
            String search = req.getParameter("search");
            String sort = req.getParameter("sort");

            String normalizedCategory = null;
            if (rawCategory != null && !rawCategory.isBlank() && !"all".equalsIgnoreCase(rawCategory.trim())) {
                normalizedCategory = JsonUtil.normalizeCategory(rawCategory);
                if (normalizedCategory == null) {
                    JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "Invalid category filter.");
                    return;
                }
            }

            List<Feedback> items;
            boolean hasSearch = search != null && !search.isBlank();
            if (hasSearch) {
                items = feedbackDAO.searchFeedback(search, normalizedCategory, sort);
            } else if (normalizedCategory != null) {
                items = feedbackDAO.getFeedbackByCategory(normalizedCategory, sort);
            } else {
                items = feedbackDAO.getAllFeedback(sort);
            }

            List<Map<String, Object>> result = new ArrayList<>(items.size());
            for (Feedback item : items) {
                result.add(JsonUtil.toFeedbackMap(item));
            }

            JsonUtil.sendJson(resp, HttpServletResponse.SC_OK, result);
        } catch (Exception ex) {
            JsonUtil.sendError(
                resp,
                HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                "Unable to retrieve feedback at this time."
            );
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        try {
            String body = JsonUtil.readRequestBody(req, JsonUtil.MAX_REQUEST_BYTES);
            if (body.isBlank()) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "Request body cannot be empty.");
                return;
            }

            JsonElement parsed;
            try {
                parsed = JsonParser.parseString(body);
            } catch (JsonSyntaxException ex) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "Malformed JSON payload.");
                return;
            }

            if (!parsed.isJsonObject()) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "JSON body must be an object.");
                return;
            }

            JsonObject json = parsed.getAsJsonObject();

            String title = getStringField(json, "title");
            String rawCategory = getStringField(json, "category");
            String description = getStringField(json, "description");

            // --- Server-side validation ---
            if (title == null || title.trim().isEmpty()) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "Title cannot be empty.");
                return;
            }
            String cleanTitle = title.trim();
            if (cleanTitle.length() > MAX_TITLE_LENGTH) {
                JsonUtil.sendError(
                    resp,
                    HttpServletResponse.SC_BAD_REQUEST,
                    "Title must not exceed " + MAX_TITLE_LENGTH + " characters."
                );
                return;
            }

            String normalizedCategory = JsonUtil.normalizeCategory(rawCategory);
            if (normalizedCategory == null) {
                JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, "Please select a valid category.");
                return;
            }

            if (description == null || description.trim().length() < MIN_DESC_LENGTH) {
                JsonUtil.sendError(
                    resp,
                    HttpServletResponse.SC_BAD_REQUEST,
                    "Description must be at least " + MIN_DESC_LENGTH + " characters."
                );
                return;
            }
            String cleanDescription = description.trim();
            if (cleanDescription.length() > MAX_DESC_LENGTH) {
                JsonUtil.sendError(
                    resp,
                    HttpServletResponse.SC_BAD_REQUEST,
                    "Description must not exceed " + MAX_DESC_LENGTH + " characters."
                );
                return;
            }

            // Server enforces status = "Pending", votes = 0, createdAt = now
            Feedback feedback = new Feedback(cleanTitle, normalizedCategory, cleanDescription);
            Feedback saved = feedbackDAO.saveFeedback(feedback);

            Map<String, Object> responsePayload = new LinkedHashMap<>();
            responsePayload.put("success", true);
            responsePayload.putAll(JsonUtil.toFeedbackMap(saved));

            JsonUtil.sendJson(resp, HttpServletResponse.SC_CREATED, responsePayload);
        } catch (IllegalArgumentException ex) {
            JsonUtil.sendError(resp, HttpServletResponse.SC_BAD_REQUEST, ex.getMessage());
        } catch (Exception ex) {
            JsonUtil.sendError(
                resp,
                HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                "Unable to save feedback at this time."
            );
        }
    }

    private String getStringField(JsonObject json, String fieldName) {
        if (!json.has(fieldName) || json.get(fieldName).isJsonNull()) {
            return null;
        }
        JsonElement el = json.get(fieldName);
        if (!el.isJsonPrimitive() || !el.getAsJsonPrimitive().isString()) {
            return null;
        }
        return el.getAsString();
    }
}

// @Override 

// protected void DELETE(HttpServletRequest req, HttpServletResponse resp throws IOException{
         
//     try{
//          String idParam=req.getParameter("id");

//          if(idParam ==null || idParam.isBlank()){
//                JsonUtil.sendError(resp,  HttpServletResponse.SC_BAD_REQUEST, "Feedback ID is Required");
//          }
//     }


// }