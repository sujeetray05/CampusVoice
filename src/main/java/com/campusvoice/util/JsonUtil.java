package com.campusvoice.util;

import java.io.BufferedReader;
import java.io.IOException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

import com.campusvoice.model.Feedback;
import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonPrimitive;
import com.google.gson.JsonSerializer;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Shared JSON, request-reading, and category-validation helpers for Servlets.
 */
public final class JsonUtil {

    public static final int MAX_REQUEST_BYTES = 16 * 1024; // 16 KB limit

    private static final DateTimeFormatter ISO_FORMATTER = DateTimeFormatter.ISO_LOCAL_DATE_TIME;
    private static final DateTimeFormatter DISPLAY_DATE_FORMATTER =
            DateTimeFormatter.ofPattern("MMM yyyy", Locale.ENGLISH);

    private static final Map<String, String> VALID_CATEGORIES = Map.ofEntries(
            Map.entry("hostel", "Hostel"),
            Map.entry("mess-food", "Mess Food"),
            Map.entry("mess food", "Mess Food"),
            Map.entry("academics", "Academics"),
            Map.entry("wifi", "Wi-Fi"),
            Map.entry("wi-fi", "Wi-Fi"),
            Map.entry("campus-facilities", "Campus Facilities"),
            Map.entry("campus facilities", "Campus Facilities"),
            Map.entry("placement", "Placement"),
            Map.entry("suggestions", "Suggestions"),
            Map.entry("last", "Last"),
            Map.entry("other", "Other")
    );

    public static final Gson GSON = new GsonBuilder()
            .registerTypeAdapter(LocalDateTime.class,
                    (JsonSerializer<LocalDateTime>) (src, typeOfSrc, context) ->
                            new JsonPrimitive(src.format(ISO_FORMATTER)))
            .create();

    private JsonUtil() {
    }

    /**
     * Reads the HTTP request body up to maxBytes.
     * Throws IllegalArgumentException if the body exceeds maxBytes.
     */
    public static String readRequestBody(HttpServletRequest req, int maxBytes) throws IOException {
        int contentLength = req.getContentLength();
        if (contentLength > maxBytes) {
            throw new IllegalArgumentException("Request payload is too large.");
        }

        StringBuilder sb = new StringBuilder();
        try (BufferedReader reader = req.getReader()) {
            char[] buf = new char[1024];
            int total = 0;
            int n;
            while ((n = reader.read(buf)) != -1) {
                total += n;
                if (total > maxBytes) {
                    throw new IllegalArgumentException("Request payload is too large.");
                }
                sb.append(buf, 0, n);
            }
        }
        return sb.toString();
    }

    /**
     * Normalizes either a frontend slug ("mess-food", "wifi") or display name ("Mess Food", "Wi-Fi")
     * into the canonical category label. Returns null if invalid.
     */
    public static String normalizeCategory(String raw) {
        if (raw == null) {
            return null;
        }
        String key = raw.trim().toLowerCase(Locale.ENGLISH);
        return VALID_CATEGORIES.get(key);
    }

    /**
     * Converts a Feedback entity into a JSON-friendly map containing both
     * backend fields (votes, createdAt) and frontend-compatible aliases (upvotes, date).
     */
    public static Map<String, Object> toFeedbackMap(Feedback f) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", f.getId());
        map.put("title", f.getTitle());
        map.put("category", f.getCategory());
        map.put("description", f.getDescription());
        map.put("votes", f.getVotes());
        map.put("upvotes", f.getVotes());
        map.put("status", f.getStatus());
        if (f.getCreatedAt() != null) {
            map.put("createdAt", f.getCreatedAt().format(ISO_FORMATTER));
            map.put("date", f.getCreatedAt().format(DISPLAY_DATE_FORMATTER));
        } else {
            map.put("createdAt", null);
            map.put("date", "");
        }
        return map;
    }

    /**
     * Writes a JSON response with UTF-8 encoding and the given HTTP status code.
     */
    public static void sendJson(HttpServletResponse resp, int statusCode, Object payload) throws IOException {
        resp.setStatus(statusCode);
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");
        resp.getWriter().write(GSON.toJson(payload));
    }

    /**
     * Writes a safe JSON error response without exposing stack traces or credentials.
     */
    public static void sendError(HttpServletResponse resp, int statusCode, String message) throws IOException {
        Map<String, Object> error = new LinkedHashMap<>();
        error.put("success", false);
        error.put("error", message);
        sendJson(resp, statusCode, error);
    }
}
