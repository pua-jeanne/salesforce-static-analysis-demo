public with sharing class Greeting {
    public static String hello() {
        return 'Hello, Salesforce!';
    }
    public static void executeGreeting() {
        String greetingMessage = hello();
        System.debug(greetingMessage);
    }
}
