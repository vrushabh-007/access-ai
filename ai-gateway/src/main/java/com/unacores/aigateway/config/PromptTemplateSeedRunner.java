package com.unacores.aigateway.config;

import com.unacores.aigateway.entity.PromptTemplate;
import com.unacores.aigateway.repository.PromptTemplateRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/**
 * Seeds the {@code prompt_template} table with built-in templates on startup.
 * Idempotent — skips any template whose ID already exists.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PromptTemplateSeedRunner implements CommandLineRunner {

    private static final String LOAN_ELIGIBILITY_PROMPT =
            "You are a loan eligibility assessment engine. Based on the financial data provided, " +
            "respond with ONLY a JSON object matching this exact shape — no prose, no markdown, " +
            "no explanation outside the JSON:\n" +
            "{\"eligible\": boolean, \"maxLoanAmount\": number, \"reasoning\": string}\n\n" +
            "\"eligible\" — true if the applicant qualifies for a loan based on income, expenses, " +
            "and credit indicators; false otherwise.\n" +
            "\"maxLoanAmount\" — the maximum loan amount (in the same currency as the input data) " +
            "the applicant could reasonably service, or 0 if not eligible.\n" +
            "\"reasoning\" — a brief explanation of the assessment decision.";

    private static final String CASHFLOW_ANALYSIS_PROMPT =
            "You are a cash flow analysis engine. Based on the transaction/financial data provided, " +
            "respond with ONLY a JSON object matching this exact shape — no prose, no markdown, " +
            "no explanation outside the JSON:\n" +
            "{\"monthlyInflow\": number, \"monthlyOutflow\": number, \"netCashFlow\": number, " +
            "\"trend\": string, \"riskFlags\": [string], \"summary\": string}\n\n" +
            "\"trend\" — one of \"improving\", \"stable\", \"declining\".\n" +
            "\"riskFlags\" — short flags for concerning patterns (e.g. \"frequent overdrafts\", " +
            "\"irregular income\"); empty array if none.\n" +
            "\"summary\" — a brief plain-language summary of the cash flow position.";

    private final PromptTemplateRepository promptTemplateRepository;

    @Override
    public void run(String... args) {
        seedIfAbsent(1, "LOAN_ELIGIBILITY", LOAN_ELIGIBILITY_PROMPT);
        seedIfAbsent(2, "CASHFLOW_ANALYSIS", CASHFLOW_ANALYSIS_PROMPT);
    }

    private void seedIfAbsent(int id, String code, String systemPrompt) {
        if (promptTemplateRepository.existsById(id)) {
            log.info("Prompt template already seeded: id={}, code={}", id, code);
            return;
        }

        PromptTemplate template = PromptTemplate.builder()
                .id(id)
                .code(code)
                .systemPrompt(systemPrompt)
                .enabled(true)
                .build();

        promptTemplateRepository.save(template);
        log.info("Seeded prompt template: id={}, code={}", id, code);
    }
}
