Feature: Dealer search attachments

  Scenario: I take a picture of the results
    Given the company "Apex Motors" is in the directory
    When I search "Apex"
    And I take a screenshot of the results
    Then I see "1" rows in the results table

  @skip
  Scenario: I export the results
    Given the company "Apex Motors" is in the directory
    When I search "Apex"
    And I click the export button
    Then the message "Export file downloaded" is displayed
