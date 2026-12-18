public with sharing class Greeting {
    public static String hello() {
        return 'Hello, Salesforce!';
    }
    public static void executeGreeting() {
        String greetingMessage = hello();
        System.debug(greetingMessage);
        for(integer i = 0; i < 30; i++) {
            List<Account> accounts = [SELECT Id, Name FROM Account LIMIT 10];
        }
    }
}
