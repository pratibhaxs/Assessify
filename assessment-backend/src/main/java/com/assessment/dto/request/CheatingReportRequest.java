package com.assessment.dto.request;
import lombok.Data;
import java.util.List;
import java.util.Map;
@Data
public class CheatingReportRequest {
    private int tabSwitches;
    private int fullscreenExits;
    private int pasteAttempts;
    private int copyAttempts;
    private List<Map<String, String>> violations;
}
